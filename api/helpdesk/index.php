<?php
/**
 * SRS Genie HelpDesk Module - PHP/MySQL API Bridge
 * Implements /api/helpdesk/* per .specs/contracts/api_contracts.md
 */
declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');

function jsonResponse(bool $success, $data = null, ?string $errorCode = null, ?string $errorMessage = null, int $status = 200): void {
    http_response_code($status);
    $payload = ['success' => $success];
    if ($data !== null) $payload['data'] = $data;
    if ($errorCode !== null) {
        $payload['error'] = ['code' => $errorCode, 'message' => $errorMessage ?? 'Error'];
    }
    echo json_encode($payload);
    exit;
}

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
$uri = parse_url($_SERVER['REQUEST_URI'] ?? '', PHP_URL_PATH) ?: '';
$path = preg_replace('#^/api/helpdesk#', '', $uri);

if ($path === '/health') {
    jsonResponse(true, ['status' => 'ok', 'module' => 'helpdesk']);
}

// Snapshot storage table (single-tenant / multi-tenant JSON sync bridge)
// In production, connect via PDO using Serverbyt DB env vars:
// $pdo = new PDO(getenv('DB_DSN'), getenv('DB_USER'), getenv('DB_PASS'), [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION]);

$storageFile = __DIR__ . '/../../data/helpdesk_snapshot.json';

if ($path === '/snapshot') {
    if ($method === 'GET') {
        if (file_exists($storageFile)) {
            $raw = file_get_contents($storageFile);
            $decoded = json_decode($raw ?: 'null', true);
            if ($decoded !== null) {
                jsonResponse(true, $decoded);
            }
        }
        jsonResponse(false, null, 'HD_NOT_FOUND', 'No snapshot stored yet', 404);
    }

    if ($method === 'PUT' || $method === 'POST') {
        $body = file_get_contents('php://input');
        $decoded = json_decode($body ?: '', true);
        if (!is_array($decoded)) {
            jsonResponse(false, null, 'HD_VALIDATION_ERROR', 'Invalid JSON snapshot', 422);
        }
        $dir = dirname($storageFile);
        if (!is_dir($dir)) {
            mkdir($dir, 0755, true);
        }
        file_put_contents($storageFile, json_encode($decoded, JSON_PRETTY_PRINT));
        jsonResponse(true, ['synced' => true]);
    }
}

if ($path === '/email-webhook' && $method === 'POST') {
    $secret = $_SERVER['HTTP_X_HELPDESK_SECRET'] ?? '';
    $expected = getenv('HELPDESK_INBOUND_SECRET') ?: 'hd-inbound-dev-secret';
    if (!hash_equals($expected, $secret)) {
        jsonResponse(false, null, 'HD_UNAUTHORIZED', 'Invalid webhook secret', 401);
    }
    $body = json_decode(file_get_contents('php://input') ?: '', true);
    if (!is_array($body) || empty($body['subject'])) {
        jsonResponse(false, null, 'HD_VALIDATION_ERROR', 'Subject is required', 422);
    }
    jsonResponse(true, ['accepted' => true, 'source' => 'Email', 'subject' => $body['subject']]);
}

if ($path === '/call-logs' && $method === 'POST') {
    $secret = $_SERVER['HTTP_X_HELPDESK_SECRET'] ?? '';
    $expected = getenv('HELPDESK_CALL_SECRET') ?: 'hd-call-dev-secret';
    if (!hash_equals($expected, $secret)) {
        jsonResponse(false, null, 'HD_UNAUTHORIZED', 'Invalid call webhook secret', 401);
    }
    $body = json_decode(file_get_contents('php://input') ?: '', true);
    if (!is_array($body) || empty($body['callerNumber'])) {
        jsonResponse(false, null, 'HD_VALIDATION_ERROR', 'callerNumber is required', 422);
    }
    jsonResponse(true, ['accepted' => true, 'callerNumber' => $body['callerNumber']]);
}

jsonResponse(false, null, 'HD_NOT_FOUND', 'Unknown HelpDesk endpoint', 404);
