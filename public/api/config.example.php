<?php
/**
 * SRS Genie - Database Configuration Template
 * Copy to config.php or let the Web Setup Wizard generate it automatically.
 */

return [
    'db_host'    => getenv('DB_HOST') ?: 'localhost',
    'db_name'    => getenv('DB_NAME') ?: 'srs_genie',
    'db_user'    => getenv('DB_USER') ?: 'root',
    'db_pass'    => getenv('DB_PASS') ?: '',
    'db_charset' => 'utf8mb4',
];
