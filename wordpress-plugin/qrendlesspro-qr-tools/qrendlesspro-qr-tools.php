<?php
/**
 * Plugin Name: QREndlessPro QR Tools
 * Plugin URI: https://qrendless.pro
 * Description: 6 free QR code tools for WordPress — Generator, Bulk QR, Customizer, Scanner, Enhancer, Decoder. 100% browser-based, no server processing. Auto-creates 6 SEO-optimized tool pages with Gutenberg blocks + shortcodes + WP Cron automation.
 * Version: 1.0.0
 * Author: QREndlessPro
 * Author URI: https://qrendless.pro
 * License: GPL v2 or later
 * License URI: https://www.gnu.org/licenses/gpl-2.0.html
 * Text Domain: qrendlesspro-qr-tools
 * Requires at least: 5.8
 * Requires PHP: 7.4
 * WC requires at least: 5.0
 *
 * QREndlessPro QR Tools — Free WordPress Plugin
 * 6 browser-based QR code tools embedded from qrendless.pro
 * Zero server processing — all tools run in the user's browser
 *
 * @package QREndlessPro_QR_Tools
 * @version 1.0.0
 */

// Exit if accessed directly
if (!defined('ABSPATH')) {
    exit;
}

// ─── Plugin Constants ──────────────────────────────────────────────────────────
define('QRENDLESSPRO_VERSION', '1.0.0');
define('QRENDLESSPRO_PLUGIN_FILE', __FILE__);
define('QRENDLESSPRO_PLUGIN_DIR', plugin_dir_path(__FILE__));
define('QRENDLESSPRO_PLUGIN_URL', plugin_dir_url(__FILE__));
define('QRENDLESSPRO_PLUGIN_BASENAME', plugin_basename(__FILE__));
define('QRENDLESSPRO_TOOL_DOMAIN', 'https://qrendless.pro');

// ─── Tool Definitions (6 tools — excludes Expiry Checker) ────────────────────
define('QRENDLESSPRO_TOOLS', json_encode(array(
    'qr-generator' => array(
        'title' => 'QR Code Generator',
        'slug' => 'qr-generator',
        'url' => QRENDLESSPRO_TOOL_DOMAIN . '/qr-generator/',
        'icon' => '🎨',
        'description' => 'Create QR codes for 1,421+ types with real-time preview.',
    ),
    'bulk-qr' => array(
        'title' => 'Bulk QR Generator',
        'slug' => 'bulk-qr',
        'url' => QRENDLESSPRO_TOOL_DOMAIN . '/bulk-qr/',
        'icon' => '📦',
        'description' => 'Generate up to 5,000 QR codes at once from CSV.',
    ),
    'qr-customize' => array(
        'title' => 'QR Code Customizer',
        'slug' => 'qr-customize',
        'url' => QRENDLESSPRO_TOOL_DOMAIN . '/qr-customize/',
        'icon' => '🖌️',
        'description' => 'Design QR codes with brand colors, logos, and frames.',
    ),
    'qr-scanner' => array(
        'title' => 'QR Code Scanner',
        'slug' => 'qr-scanner',
        'url' => QRENDLESSPRO_TOOL_DOMAIN . '/qr-scanner/',
        'icon' => '📷',
        'description' => 'Scan QR codes from camera or images. 13+ formats.',
    ),
    'qr-enhancer' => array(
        'title' => 'QR Code Enhancer',
        'slug' => 'qr-enhancer',
        'url' => QRENDLESSPRO_TOOL_DOMAIN . '/qr-enhancer/',
        'icon' => '✨',
        'description' => 'Fix blurry QR codes, upscale to 4K, repair damage.',
    ),
    'qr-decoder' => array(
        'title' => 'QR Code Decoder',
        'slug' => 'qr-decoder',
        'url' => QRENDLESSPRO_TOOL_DOMAIN . '/qr-decoder/',
        'icon' => '🔍',
        'description' => 'Decode QR codes to JSON, Python, JavaScript, and more.',
    ),
)));

// ─── Include Required Files ──────────────────────────────────────────────────
require_once QRENDLESSPRO_PLUGIN_DIR . 'includes/class-pages.php';
require_once QRENDLESSPRO_PLUGIN_DIR . 'includes/class-shortcodes.php';
require_once QRENDLESSPRO_PLUGIN_DIR . 'includes/class-blocks.php';
require_once QRENDLESSPRO_PLUGIN_DIR . 'includes/class-cron.php';
require_once QRENDLESSPRO_PLUGIN_DIR . 'includes/class-analytics.php';

// ─── Activation Hook — Create 6 tool pages ───────────────────────────────────
register_activation_hook(__FILE__, function () {
    $pages = QREndlessPro_Pages::instance();
    $pages->create_pages();

    // Schedule cron events
    $cron = QREndlessPro_Cron::instance();
    $cron->schedule_events();

    // Set activation flag
    update_option('qrendlesspro_activated', time());
    update_option('qrendlesspro_version', QRENDLESSPRO_VERSION);

    // Create analytics table
    $analytics = QREndlessPro_Analytics::instance();
    $analytics->create_table();

    flush_rewrite_rules();
});

// ─── Deactivation Hook ─────────────────────────────────────────────────────────
register_deactivation_hook(__FILE__, function () {
    // Clear cron schedules
    $cron = QREndlessPro_Cron::instance();
    $cron->clear_schedules();

    flush_rewrite_rules();
});

// ─── Uninstall Hook — Remove pages only if user opts in ────────────────────
register_uninstall_hook(__FILE__, function () {
    // Only remove pages if user explicitly enabled "remove on uninstall"
    if (get_option('qrendlesspro_remove_on_uninstall') === 'yes') {
        $pages = QREndlessPro_Pages::instance();
        $pages->delete_pages();
    }
    delete_option('qrendlesspro_activated');
    delete_option('qrendlesspro_version');
    delete_option('qrendlesspro_remove_on_uninstall');
    delete_option('qrendlesspro_settings');
});

// ─── Enqueue Frontend Assets ─────────────────────────────────────────────────
add_action('wp_enqueue_scripts', function () {
    // Plugin CSS
    wp_enqueue_style(
        'qrendlesspro-style',
        QRENDLESSPRO_PLUGIN_URL . 'assets/css/plugin.css',
        array(),
        QRENDLESSPRO_VERSION
    );

    // Plugin JS
    wp_enqueue_script(
        'qrendlesspro-script',
        QRENDLESSPRO_PLUGIN_URL . 'assets/js/plugin.js',
        array(),
        QRENDLESSPRO_VERSION,
        true
    );

    // Pass tool URLs to JS
    wp_localize_script('qrendlesspro-script', 'qrendlesspro', array(
        'tools' => json_decode(QRENDLESSPRO_TOOLS, true),
        'ajaxUrl' => admin_url('admin-ajax.php'),
        'nonce' => wp_create_nonce('qrendlesspro_nonce'),
        'domain' => QRENDLESSPRO_TOOL_DOMAIN,
    ));
});

// ─── Add Settings Link on Plugins Page ────────────────────────────────────────
add_filter('plugin_action_links_' . QRENDLESSPRO_PLUGIN_BASENAME, function ($links) {
    $settings_link = '<a href="' . admin_url('admin.php?page=qrendlesspro-settings') . '">Settings</a>';
    array_unshift($links, $settings_link);
    return $links;
});

// ─── Initialize Classes ──────────────────────────────────────────────────────
add_action('plugins_loaded', function () {
    QREndlessPro_Pages::instance();
    QREndlessPro_Shortcodes::instance();
    QREndlessPro_Blocks::instance();
    QREndlessPro_Cron::instance();
    QREndlessPro_Analytics::instance();
});
