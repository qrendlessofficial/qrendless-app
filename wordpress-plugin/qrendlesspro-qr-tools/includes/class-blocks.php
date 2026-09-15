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
        add_action('init', array($this, 'register_blocks'));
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
