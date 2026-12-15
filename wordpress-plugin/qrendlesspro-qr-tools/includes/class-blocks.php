<?php
/**
 * QREndlessPro Blocks — Gutenberg block registration
 *
 * Registers 6 custom blocks for the WordPress block editor.
 * Each block embeds a QR tool via iframe.
 *
 * @package QREndlessPro_QR_Tools
 */

if (!defined('ABSPATH')) exit;

class QREndlessPro_Blocks {

    private static $instance = null;

    public static function instance() {
        if (self::$instance === null) {
            self::$instance = new self();
        }
        return self::$instance;
    }

    private function __construct() {
        // Register the custom block category (so blocks appear in the editor)
        add_filter('block_categories_all', array($this, 'register_block_category'), 10, 2);
        add_filter('block_categories', array($this, 'register_block_category_legacy'), 10, 2);
        
        // Register blocks + editor script on init
        add_action('init', array($this, 'register_blocks'));
        
        // Enqueue editor script
        add_action('enqueue_block_editor_assets', array($this, 'enqueue_editor_assets'));
    }

    /**
     * Register the "QREndlessPro QR Tools" block category.
     * WP 5.8+ uses block_categories_all filter.
     */
    public function register_block_category($categories, $post) {
        // Check if our category already exists
        $exists = false;
        foreach ($categories as $category) {
            if (isset($category['slug']) && $category['slug'] === 'qrendlesspro') {
                $exists = true;
                break;
            }
        }

        if (!$exists) {
            $categories[] = array(
                'slug' => 'qrendlesspro',
                'title' => __('QREndlessPro QR Tools', 'qrendlesspro-qr-tools'),
                'icon' => 'qrcode',
            );
        }

        return $categories;
    }

    /**
     * Legacy filter for WP < 5.8.
     */
    public function register_block_category_legacy($categories, $post) {
        return $this->register_block_category($categories, $post);
    }

    /**
     * Enqueue the block editor script so blocks show up in the editor.
     */
    public function enqueue_editor_assets() {
        wp_enqueue_script('qrendlesspro-blocks-editor');
    }

    /**
     * Register 6 Gutenberg blocks using the block.json pattern.
     */
    public function register_blocks() {
        $tools = json_decode(QRENDLESSPRO_TOOLS, true);

        foreach ($tools as $key => $tool) {
            $block_name = 'qrendlesspro/' . str_replace('-', '_', $key);

            register_block_type($block_name, array(
                'render_callback' => function($attributes) use ($tool) {
                    $height = isset($attributes['height']) ? $attributes['height'] : '800px';
                    $url = esc_url($tool['url']);
                    $title = esc_attr($tool['title']);

                    $html = '<div class="qrendlesspro-block">' . "\n";
                    $html .= '  <iframe' . "\n";
                    $html .= '    src="' . $url . '"' . "\n";
                    $html .= '    title="' . $title . '"' . "\n";
                    $html .= '    loading="lazy"' . "\n";
                    $html .= '    referrerpolicy="strict-origin-when-cross-origin"' . "\n";
                    $html .= '    allow="camera; clipboard-read; clipboard-write"' . "\n";
                    $html .= '    sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-modals"' . "\n";
                    $html .= '    style="width:100%;height:' . esc_attr($height) . ';border:0;border-radius:12px;"' . "\n";
                    $html .= '  ></iframe>' . "\n";
                    $html .= '</div>';

                    return $html;
                },
                'attributes' => array(
                    'height' => array(
                        'type' => 'string',
                        'default' => '800px',
                    ),
                ),
            ));
        }

        // Register block editor script
        wp_register_script(
            'qrendlesspro-blocks-editor',
            QRENDLESSPRO_PLUGIN_URL . 'assets/js/blocks.js',
            array('wp-blocks', 'wp-element', 'wp-components', 'wp-editor'),
            QRENDLESSPRO_VERSION
        );
    }
}
