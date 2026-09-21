<?php
/**
 * QREndlessPro Cron — WP Cron automation for QR generation
 *
 * Automates QR code generation for new posts, products, and scheduled batches.
 *
 * @package QREndlessPro_QR_Tools
 */

if (!defined('ABSPATH')) exit;

class QREndlessPro_Cron {

    private static $instance = null;

    public static function instance() {
        if (self::$instance === null) {
            self::$instance = new self();
        }
        return self::$instance;
    }

    private function __construct() {
        // Auto-generate QR code when a post is published
        add_action('publish_post', array($this, 'auto_generate_post_qr'), 10, 2);
        add_action('publish_page', array($this, 'auto_generate_post_qr'), 10, 2);

        // WooCommerce product QR
        add_action('woocommerce_process_product_meta', array($this, 'auto_generate_product_qr'), 10, 1);

        // Custom cron schedule
        add_filter('cron_schedules', array($this, 'add_cron_schedule'));
    }

    /**
     * Schedule cron events on activation.
     */
    public function schedule_events() {
        if (!wp_next_scheduled('qrendlesspro_daily_maintenance')) {
            wp_schedule_event(time(), 'daily', 'qrendlesspro_daily_maintenance');
        }
    }

    /**
     * Clear cron schedules on deactivation.
     */
    public function clear_schedules() {
        $timestamp = wp_next_scheduled('qrendlesspro_daily_maintenance');
        if ($timestamp) {
            wp_unschedule_event($timestamp, 'qrendlesspro_daily_maintenance');
        }
    }

    /**
     * Add custom cron schedule (every 6 hours).
     */
    public function add_cron_schedule($schedules) {
        $schedules['qrendlesspro_every_6h'] = array(
            'interval' => 6 * HOUR_IN_SECONDS,
            'display' => 'Every 6 Hours',
        );
        return $schedules;
    }

    /**
     * Auto-generate a QR code link for newly published posts.
     * The QR code itself is generated browser-side — PHP only stores the URL
     * that will be encoded.
     */
    public function auto_generate_post_qr($post_id, $post) {
        // Skip revisions and autosaves
        if (wp_is_post_revision($post_id) || wp_is_post_autosave($post_id)) {
            return;
        }

        // Get the post permalink
        $permalink = get_permalink($post_id);
        if (!$permalink) return;

        // Store the QR target URL in post meta
        update_post_meta($post_id, '_qrendlesspro_qr_url', $permalink);

        // Optionally inject a QR shortcode at the end of the post
        if (get_option('qrendlesspro_auto_inject_qr') === 'yes') {
            $content = $post->post_content;
            if (strpos($content, '[qrenqrto_generator') === false) {
                $qr_block = "\n\n<!-- QREndlessPro Auto-QR -->\n[qrenqrto_generator tool=\"qr-generator\" height=\"300px\"]\n<!-- /QREndlessPro Auto-QR -->\n";
                wp_update_post(array(
                    'ID' => $post_id,
                    'post_content' => $content . $qr_block,
                ));
            }
        }
    }

    /**
     * Auto-generate QR code for WooCommerce products.
     */
    public function auto_generate_product_qr($post_id) {
        $permalink = get_permalink($post_id);
        if ($permalink) {
            update_post_meta($post_id, '_qrendlesspro_product_qr_url', $permalink);
        }
    }
}
