<?php
/**
 * QREndlessPro Analytics — Scan tracking via WordPress database
 *
 * Tracks QR code scans using the WordPress $wpdb API.
 * No external analytics service — all data stays on the WP site.
 *
 * @package QREndlessPro_QR_Tools
 */

if (!defined('ABSPATH')) exit;

class QREndlessPro_Analytics {

    private static $instance = null;
    private $table_name;

    public static function instance() {
        if (self::$instance === null) {
            self::$instance = new self();
        }
        return self::$instance;
    }

    private function __construct() {
        global $wpdb;
        $this->table_name = $wpdb->prefix . 'qrendlesspro_scans';

        // AJAX endpoint for tracking scans
        add_action('wp_ajax_qrendlesspro_track_scan', array($this, 'track_scan'));
        add_action('wp_ajax_nopriv_qrendlesspro_track_scan', array($this, 'track_scan'));

        // Admin menu
        add_action('admin_menu', array($this, 'add_admin_menu'));
    }

    /**
     * Create the scans tracking table on activation.
     */
    public function create_table() {
        global $wpdb;

        $charset_collate = $wpdb->get_charset_collate();

        $sql = "CREATE TABLE IF NOT EXISTS {$this->table_name} (
            id mediumint(9) NOT NULL AUTO_INCREMENT,
            tool varchar(50) NOT NULL,
            post_id bigint(20) DEFAULT NULL,
            scan_url text NOT NULL,
            scanned_at datetime DEFAULT CURRENT_TIMESTAMP NOT NULL,
            ip_hash varchar(64) DEFAULT NULL,
            user_agent varchar(255) DEFAULT NULL,
            PRIMARY KEY (id),
            KEY tool (tool),
            KEY post_id (post_id),
            KEY scanned_at (scanned_at)
        ) {$charset_collate};";

        require_once ABSPATH . 'wp-admin/includes/upgrade.php';
        dbDelta($sql);

        // Store DB version
        update_option('qrendlesspro_db_version', QRENDLESSPRO_VERSION);
    }

    /**
     * Track a scan via AJAX.
     * NOTE: This only tracks page visits (not actual QR scans which happen
     * browser-side). It counts how many times each tool page was viewed.
     */
    public function track_scan() {
        check_ajax_referer('qrendlesspro_nonce', 'nonce');

        $tool = sanitize_text_field($_POST['tool'] ?? '');
        $post_id = intval($_POST['post_id'] ?? 0);

        if (empty($tool)) {
            wp_send_json_error('Missing tool parameter');
        }

        global $wpdb;

        // Hash the IP for privacy (never store raw IP)
        $ip = $_SERVER['REMOTE_ADDR'] ?? '';
        $ip_hash = !empty($ip) ? wp_hash($ip) : null;

        $wpdb->insert(
            $this->table_name,
            array(
                'tool' => $tool,
                'post_id' => $post_id,
                'scan_url' => esc_url_raw($_POST['url'] ?? ''),
                'ip_hash' => $ip_hash,
                'user_agent' => sanitize_text_field($_SERVER['HTTP_USER_AGENT'] ?? ''),
            ),
            array('%s', '%d', '%s', '%s', '%s')
        );

        wp_send_json_success('Scan tracked');
    }

    /**
     * Add admin analytics menu.
     */
    public function add_admin_menu() {
        add_submenu_page(
            'qrendlesspro-settings',
            'QR Analytics',
            'Analytics',
            'manage_options',
            'qrendlesspro-analytics',
            array($this, 'render_analytics_page')
        );
    }

    /**
     * Render the analytics admin page.
     */
    public function render_analytics_page() {
        global $wpdb;

        $total = $wpdb->get_var("SELECT COUNT(*) FROM {$this->table_name}");
        $by_tool = $wpdb->get_results(
            "SELECT tool, COUNT(*) as count FROM {$this->table_name}
             GROUP BY tool ORDER BY count DESC"
        );

        echo '<div class="wrap">';
        echo '<h1>QR Tools Analytics</h1>';
        echo '<p>Total page views: <strong>' . intval($total) . '</strong></p>';

        if ($by_tool) {
            echo '<table class="widefat striped">';
            echo '<thead><tr><th>Tool</th><th>Views</th></tr></thead>';
            echo '<tbody>';
            foreach ($by_tool as $row) {
                echo '<tr>';
                echo '<td>' . esc_html($row->tool) . '</td>';
                echo '<td>' . intval($row->count) . '</td>';
                echo '</tr>';
            }
            echo '</tbody></table>';
        } else {
            echo '<p>No data yet. Analytics will appear once visitors use the tool pages.</p>';
        }

        echo '</div>';
    }
}
