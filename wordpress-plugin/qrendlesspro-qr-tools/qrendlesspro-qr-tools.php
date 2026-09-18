<?php
/**
 * Plugin Name: QREndlessPro QR Tools
 * Description: 6 free QR code tools for WordPress — Generator, Bulk QR, Customizer, Scanner, Enhancer, Decoder. 100% browser-based, no server processing. Auto-creates 6 SEO-optimized tool pages with Gutenberg blocks + shortcodes + WP Cron automation.
 * Version: 1.0.2
 * Author: QREndlessPro
 * Author URI: https://qrendless.pro/about/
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
define('QRENDLESSPRO_VERSION', '1.0.2');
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

// ─── Activation Hook — Set up plugin (NO silent page creation) ────────────────
register_activation_hook(__FILE__, function () {
    // Set activation flag — setup screen will show on next admin page load
    update_option('qrendlesspro_activated', time());
    update_option('qrendlesspro_version', QRENDLESSPRO_VERSION);
    update_option('qrendlesspro_needs_setup', 'yes');

    // Create analytics table (lightweight, non-intrusive)
    $analytics = QREndlessPro_Analytics::instance();
    $analytics->create_table();

    // NOTE: Pages are NOT auto-created on activation.
    // User will see a setup screen with checkboxes to choose which pages to create.
    // WP Cron is NOT scheduled — only used if user enables specific automation features.

    flush_rewrite_rules();
});

// ─── Admin Notice: Show setup screen after activation ─────────────────────────
add_action('admin_notices', function () {
    if (get_option('qrendlesspro_needs_setup') === 'yes' && current_user_can('manage_options')) {
        $setup_url = admin_url('admin.php?page=qrendlesspro-settings&setup=1');
        ?>
        <div class="notice notice-success is-dismissible">
            <p><strong>QREndlessPro QR Tools activated!</strong> → <a href="<?php echo esc_url($setup_url); ?>">Choose which tool pages to create →</a></p>
            <p class="description">6 QR code tools are ready. Select which pages you want on your site.</p>
        </div>
        <?php
    }
});

// ─── Deactivation Hook ─────────────────────────────────────────────────────────
register_deactivation_hook(__FILE__, function () {
    // Clear cron schedules
    $cron = QREndlessPro_Cron::instance();
    $cron->clear_schedules();

    flush_rewrite_rules();
});

// ─── Uninstall Hook — Named function (closures cause fatal error on activation) ─
function qrendlesspro_do_uninstall() {
    // Only remove pages if user explicitly enabled "remove on uninstall"
    if (get_option('qrendlesspro_remove_on_uninstall') === 'yes') {
        $pages = QREndlessPro_Pages::instance();
        $pages->delete_pages();
    }
    delete_option('qrendlesspro_activated');
    delete_option('qrendlesspro_version');
    delete_option('qrendlesspro_remove_on_uninstall');
    delete_option('qrendlesspro_settings');
    delete_option('qrendlesspro_show_credit');
    delete_option('qrendlesspro_needs_setup');
    delete_option('qrendlesspro_pages');
    delete_option('qrendlesspro_auto_inject_qr');
}
register_uninstall_hook(__FILE__, 'qrendlesspro_do_uninstall');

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

// ─── Admin Menu — Settings + Tool Pages Quick Access ─────────────────────────
add_action('admin_menu', function () {
    // Main settings page
    add_menu_page(
        __('QREndlessPro QR Tools', 'qrendlesspro-qr-tools'),
        __('QR Tools', 'qrendlesspro-qr-tools'),
        'manage_options',
        'qrendlesspro-settings',
        'qrendlesspro_render_settings_page',
        'dashicons-qrcode',
        30
    );

    // Submenu: Tool Pages (links to each auto-created page)
    add_submenu_page(
        'qrendlesspro-settings',
        __('Tool Pages', 'qrendlesspro-qr-tools'),
        __('Tool Pages', 'qrendlesspro-qr-tools'),
        'manage_options',
        'qrendlesspro-tool-pages',
        'qrendlesspro_render_tool_pages'
    );

    // Submenu: Shortcode Reference
    add_submenu_page(
        'qrendlesspro-settings',
        __('Shortcodes', 'qrendlesspro-qr-tools'),
        __('Shortcodes', 'qrendlesspro-qr-tools'),
        'manage_options',
        'qrendlesspro-shortcodes',
        'qrendlesspro_render_shortcodes_page'
    );
});

// ─── Settings Page Renderer ───────────────────────────────────────────────────
function qrendlesspro_render_settings_page() {
    $pages = get_option('qrendlesspro_pages', array());
    $tools = json_decode(QRENDLESSPRO_TOOLS, true);
    $needs_setup = get_option('qrendlesspro_needs_setup') === 'yes';
    
    // Handle setup form submission
    if (isset($_POST['qrendlesspro_setup_submit']) && check_admin_referer('qrendlesspro_setup')) {
        $selected = isset($_POST['qrendlesspro_create_pages']) ? array_map('sanitize_text_field', $_POST['qrendlesspro_create_pages']) : array();
        if (!empty($selected)) {
            $pages_obj = QREndlessPro_Pages::instance();
            $created = $pages_obj->create_selected_pages($selected);
            update_option('qrendlesspro_pages', $created);
            update_option('qrendlesspro_needs_setup', 'no');
            echo '<div class="notice notice-success is-dismissible"><p><strong>' . count($created) . ' pages created!</strong> You can edit them under Pages in your WordPress admin.</p></div>';
            $pages = $created;
            $needs_setup = false;
        }
    }
    ?>
    <div class="wrap">
        <h1>QR Tools Settings</h1>
        <p>6 free QR code tools powered by <a href="https://qrendless.pro" target="_blank" rel="noopener">QREndlessPro</a>. All tools run 100% in your browser — no server processing.</p>

        <?php if ($needs_setup): ?>
        <!-- SETUP SCREEN — user chooses which pages to create -->
        <div class="notice notice-info" style="padding:1rem;">
            <h2 style="margin-top:0;">QREndlessPro Setup</h2>
            <p><strong>Choose which QR tool pages to create on your site.</strong></p>
            <p class="description">Each page includes the interactive tool + unique SEO content. You can edit or delete them later like any WordPress page.</p>
            
            <form method="post" action="">
                <?php wp_nonce_field('qrendlesspro_setup'); ?>
                <table class="widefat" style="margin:1rem 0;">
                    <thead>
                        <tr>
                            <th style="width:40px;">Create?</th>
                            <th>Tool</th>
                            <th>Page URL</th>
                            <th>Description</th>
                        </tr>
                    </thead>
                    <tbody>
                    <?php foreach ($tools as $key => $tool):
                        $existing_page = get_page_by_path($tool['slug'], OBJECT, 'page');
                    ?>
                        <tr>
                            <td><input type="checkbox" name="qrendlesspro_create_pages[]" value="<?php echo esc_attr($key); ?>" <?php echo $existing_page ? '' : 'checked'; ?> /></td>
                            <td><strong><?php echo esc_html($tool['title']); ?></strong><?php echo $existing_page ? ' <span style="color:#d63638;">(page already exists)</span>' : ''; ?></td>
                            <td><code>/<?php echo esc_html($tool['slug']); ?>/</code></td>
                            <td><?php echo esc_html($tool['description']); ?></td>
                        </tr>
                    <?php endforeach; ?>
                    </tbody>
                </table>
                <p>
                    <input type="submit" name="qrendlesspro_setup_submit" class="button button-primary" value="Create Selected Pages" />
                    <a href="<?php echo esc_url(admin_url('admin.php?page=qrendlesspro-settings')); ?>" class="button">Skip — I'll use shortcodes only</a>
                </p>
            </form>
        </div>
        <?php else: ?>
        
        <!-- EXISTING PAGES TABLE -->
        <h2>Tool Pages</h2>
        <table class="widefat striped">
            <thead>
                <tr>
                    <th>Tool</th>
                    <th>Page</th>
                    <th>URL</th>
                    <th>Shortcode</th>
                </tr>
            </thead>
            <tbody>
            <?php foreach ($tools as $key => $tool):
                $page_id = $pages[$key] ?? 0;
                $page_url = $page_id ? get_permalink($page_id) : '#';
                $shortcode_map = array(
                    'qr-generator' => 'qrenqrto_generator',
                    'bulk-qr' => 'qrenqrto_bulk',
                    'qr-customize' => 'qrenqrto_customize',
                    'qr-scanner' => 'qrenqrto_scanner',
                    'qr-enhancer' => 'qrenqrto_enhancer',
                    'qr-decoder' => 'qrenqrto_decoder',
                );
                $shortcode = $shortcode_map[$key] ?? 'qrenqrto_generator';
            ?>
                <tr>
                    <td><strong><?php echo esc_html($tool['title']); ?></strong></td>
                    <td><?php echo $page_id ? '<a href="' . esc_url(get_edit_post_link($page_id)) . '">Edit</a>' : 'Not created — use shortcode'; ?></td>
                    <td><?php echo $page_url !== '#' ? '<a href="' . esc_url($page_url) . '" target="_blank">View</a>' : 'N/A'; ?></td>
                    <td><code>[<?php echo esc_html($shortcode); ?>]</code></td>
                </tr>
            <?php endforeach; ?>
            </tbody>
        </table>

        <h2>Settings</h2>
        <form method="post" action="options.php">
            <?php settings_fields('qrendlesspro_settings_group'); ?>
            <table class="form-table">
                <tr>
                    <th>Auto-inject QR code into blog posts</th>
                    <td>
                        <input type="checkbox" name="qrendlesspro_auto_inject_qr" value="yes" <?php checked(get_option('qrendlesspro_auto_inject_qr'), 'yes'); ?> />
                        <p class="description">Automatically adds a QR code linking to the post at the bottom of each new blog post. <strong>Enables WP-Cron for this feature.</strong></p>
                    </td>
                </tr>
                <tr>
                    <th>Remove pages on uninstall</th>
                    <td>
                        <input type="checkbox" name="qrendlesspro_remove_on_uninstall" value="yes" <?php checked(get_option('qrendlesspro_remove_on_uninstall'), 'yes'); ?> />
                        <p class="description">If checked, all tool pages will be deleted when you uninstall the plugin. (Deactivating does NOT delete pages.)</p>
                    </td>
                </tr>
                <tr>
                    <th>Show "Powered by" credit</th>
                    <td>
                        <input type="checkbox" name="qrendlesspro_show_credit" value="yes" <?php checked(get_option('qrendlesspro_show_credit'), 'yes'); ?> />
                        <p class="description">If checked, a small "Powered by QREndlessPro" link will appear below each embedded tool. Off by default — enable only if you want to support QREndlessPro.</p>
                    </td>
                </tr>
            </table>
            <?php submit_button('Save Settings'); ?>
        </form>
        <?php endif; ?>
    </div>
    <?php
}

// ─── Tool Pages Submenu Renderer ─────────────────────────────────────────────
function qrendlesspro_render_tool_pages() {
    $pages = get_option('qrendlesspro_pages', array());
    $tools = json_decode(QRENDLESSPRO_TOOLS, true);
    ?>
    <div class="wrap">
        <h1>QR Tool Pages</h1>
        <p>These pages were auto-created on plugin activation. You can edit them like any WordPress page.</p>
        <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:1rem;margin-top:1rem;">
        <?php foreach ($tools as $key => $tool):
            $page_id = $pages[$key] ?? 0;
            $edit_url = $page_id ? get_edit_post_link($page_id) : '#';
            $view_url = $page_id ? get_permalink($page_id) : '#';
        ?>
            <div style="border:1px solid #ddd;border-radius:8px;padding:1rem;">
                <h3 style="margin-top:0;"><?php echo esc_html($tool['title']); ?></h3>
                <p style="color:#666;font-size:0.9rem;"><?php echo esc_html($tool['description']); ?></p>
                <p>
                    <?php if ($page_id): ?>
                        <a href="<?php echo esc_url($edit_url); ?>" class="button button-small">Edit Page</a>
                        <a href="<?php echo esc_url($view_url); ?>" target="_blank" class="button button-small">View Page</a>
                    <?php else: ?>
                        <span style="color:#d63638;">Page not created</span>
                    <?php endif; ?>
                </p>
            </div>
        <?php endforeach; ?>
        </div>
    </div>
    <?php
}

// ─── Shortcodes Reference Page ───────────────────────────────────────────────
function qrendlesspro_render_shortcodes_page() {
    $shortcodes = array(
        array('tag' => 'qrenqrto_generator', 'tool' => 'QR Generator', 'desc' => 'Create QR codes for 1,421+ types'),
        array('tag' => 'qrenqrto_bulk', 'tool' => 'Bulk QR Generator', 'desc' => 'Generate up to 5,000 codes at once'),
        array('tag' => 'qrenqrto_customize', 'tool' => 'QR Customizer', 'desc' => 'Design with brand colors, logos, frames'),
        array('tag' => 'qrenqrto_scanner', 'tool' => 'QR Scanner', 'desc' => 'Scan from camera or images, 13+ formats'),
        array('tag' => 'qrenqrto_enhancer', 'tool' => 'QR Enhancer', 'desc' => 'Fix blurry QR, upscale to 4K, repair'),
        array('tag' => 'qrenqrto_decoder', 'tool' => 'QR Decoder', 'desc' => 'Decode QR to JSON, Python, JS, 9 formats'),
    );
    ?>
    <div class="wrap">
        <h1>Shortcodes Reference</h1>
        <p>Use these shortcodes in any post or page to embed a QR tool:</p>
        <table class="widefat striped">
            <thead>
                <tr>
                    <th>Shortcode</th>
                    <th>Tool</th>
                    <th>Description</th>
                    <th>Example</th>
                </tr>
            </thead>
            <tbody>
            <?php foreach ($shortcodes as $sc): ?>
                <tr>
                    <td><code>[<?php echo esc_html($sc['tag']); ?>]</code></td>
                    <td><strong><?php echo esc_html($sc['tool']); ?></strong></td>
                    <td><?php echo esc_html($sc['desc']); ?></td>
                    <td><code>[<?php echo esc_html($sc['tag']); ?> height="600px"]</code></td>
                </tr>
            <?php endforeach; ?>
            </tbody>
        </table>
        <h2>Attributes</h2>
        <table class="widefat">
            <thead><tr><th>Attribute</th><th>Default</th><th>Description</th></tr></thead>
            <tbody>
                <tr><td><code>height</code></td><td><code>800px</code></td><td>Height of the tool iframe. Use any CSS value (e.g. <code>600px</code>, <code>100vh</code>).</td></tr>
                <tr><td><code>width</code></td><td><code>100%</code></td><td>Width of the tool iframe.</td></tr>
            </tbody>
        </table>
    </div>
    <?php
}

// ─── Register Settings ────────────────────────────────────────────────────────
add_action('admin_init', function () {
    register_setting('qrendlesspro_settings_group', 'qrendlesspro_auto_inject_qr', array(
        'type' => 'string',
        'sanitize_callback' => 'sanitize_text_field',
        'default' => '',
    ));
    register_setting('qrendlesspro_settings_group', 'qrendlesspro_remove_on_uninstall', array(
        'type' => 'string',
        'sanitize_callback' => 'sanitize_text_field',
        'default' => '',
    ));
    register_setting('qrendlesspro_settings_group', 'qrendlesspro_show_credit', array(
        'type' => 'string',
        'sanitize_callback' => 'sanitize_text_field',
        'default' => '',
    ));
});

// ─── Initialize Classes ──────────────────────────────────────────────────────
add_action('plugins_loaded', function () {
    QREndlessPro_Pages::instance();
    QREndlessPro_Shortcodes::instance();
    QREndlessPro_Blocks::instance();
    QREndlessPro_Cron::instance();
    QREndlessPro_Analytics::instance();
});
