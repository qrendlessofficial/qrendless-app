<?php
/**
 * QREndlessPro Shortcodes — [qrenqrto_generator], [qrenqrto_scanner], etc.
 *
 * @package QREndlessPro_QR_Tools
 */

if (!defined('ABSPATH')) exit;

class QREndlessPro_Shortcodes {

    private static $instance = null;

    public static function instance() {
        if (self::$instance === null) {
            self::$instance = new self();
        }
        return self::$instance;
    }

    private function __construct() {
        // Register shortcodes for all 6 tools
        add_shortcode('qrenqrto_generator', array($this, 'render_tool'));
        add_shortcode('qrenqrto_bulk', array($this, 'render_tool'));
        add_shortcode('qrenqrto_customize', array($this, 'render_tool'));
        add_shortcode('qrenqrto_scanner', array($this, 'render_tool'));
        add_shortcode('qrenqrto_enhancer', array($this, 'render_tool'));
        add_shortcode('qrenqrto_decoder', array($this, 'render_tool'));
    }

    /**
     * Render a tool iframe via shortcode.
     * Usage: [qrenqrto_generator height="600px"]
     */
    public function render_tool($atts = array()) {
        $atts = shortcode_atts(array(
            'tool' => '',
            'height' => '800px',
            'width' => '100%',
        ), $atts, 'qrendlesspro');

        // Determine which tool based on the shortcode tag
        $tag = $this->get_current_shortcode_tag();

        // Map shortcode tag to tool key
        $tool_map = array(
            'qrenqrto_generator' => 'qr-generator',
            'qrenqrto_bulk' => 'bulk-qr',
            'qrenqrto_customize' => 'qr-customize',
            'qrenqrto_scanner' => 'qr-scanner',
            'qrenqrto_enhancer' => 'qr-enhancer',
            'qrenqrto_decoder' => 'qr-decoder',
        );

        $tool_key = $tool_map[$tag] ?? 'qr-generator';

        // Allow overriding via 'tool' attribute
        if (!empty($atts['tool']) && isset($tool_map[$atts['tool']])) {
            $tool_key = $tool_map[$atts['tool']];
        }

        $tools = json_decode(QRENDLESSPRO_TOOLS, true);

        if (!isset($tools[$tool_key])) {
            return '<p>QR tool not found.</p>';
        }

        $tool = $tools[$tool_key];
        $url = esc_url($tool['url']);
        $title = esc_attr($tool['title']);
        $height = esc_attr($atts['height']);
        $width = esc_attr($atts['width']);

        $html = '<div class="qrendlesspro-embed">' . "\n";
        $html .= '  <iframe' . "\n";
        $html .= '    src="' . $url . '"' . "\n";
        $html .= '    title="' . $title . '"' . "\n";
        $html .= '    class="qrendlesspro-iframe-shortcode"' . "\n";
        $html .= '    loading="lazy"' . "\n";
        $html .= '    referrerpolicy="strict-origin-when-cross-origin"' . "\n";
        $html .= '    allow="camera; clipboard-read; clipboard-write"' . "\n";
        $html .= '    sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-modals"' . "\n";
        $html .= '    style="width:' . $width . ';height:' . $height . ';border:0;border-radius:12px;"' . "\n";
        $html .= '  ></iframe>' . "\n";
        // Credit link only shows if admin explicitly opts in (Guideline 10 compliance)
        if (get_option('qrendlesspro_show_credit') === 'yes') {
            $html .= '  <p class="qrendlesspro-attribution-small">Powered by <a href="https://qrendless.pro" target="_blank" rel="noopener nofollow">QREndlessPro</a></p>' . "\n";
        }
        $html .= '</div>' . "\n";

        return $html;
    }

    /**
     * Get the current shortcode tag being processed.
     */
    private function get_current_shortcode_tag() {
        global $shortcode_tags;
        // Walk the backtrace to find the calling shortcode
        $bt = debug_backtrace(DEBUG_BACKTRACE_IGNORE_ARGS, 5);
        foreach ($bt as $frame) {
            if (isset($frame['function']) && isset($shortcode_tags[$frame['function']])) {
                return $frame['function'];
            }
        }
        return 'qrenqrto_generator';
    }
}
