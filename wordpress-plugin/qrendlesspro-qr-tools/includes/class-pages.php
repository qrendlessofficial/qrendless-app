<?php
/**
 * QREndlessPro Pages — Auto-create 6 tool pages on activation
 *
 * Creates SEO-optimized WordPress pages for each QR tool.
 * Each page contains UNIQUE content (not copied from qrendless.pro)
 * + an iframe embedding the browser-based tool from qrendless.pro.
 *
 * @package QREndlessPro_QR_Tools
 */

if (!defined('ABSPATH')) exit;

class QREndlessPro_Pages {

    private static $instance = null;

    public static function instance() {
        if (self::$instance === null) {
            self::$instance = new self();
        }
        return self::$instance;
    }

    private function __construct() {}

    /**
     * Get the 6 tool definitions.
     */
    public function get_tools() {
        return json_decode(QRENDLESSPRO_TOOLS, true);
    }

    /**
     * Create SELECTED tool pages (user chooses which via setup screen).
     * Only creates pages that don't already exist (by slug).
     */
    public function create_selected_pages($selected_keys = array()) {
        $tools = $this->get_tools();
        $existing_pages = get_option('qrendlesspro_pages', array());
        $created = $existing_pages; // Preserve previously created pages

        foreach ($selected_keys as $key) {
            if (!isset($tools[$key])) continue;

            $tool = $tools[$key];

            // Check if page already exists by slug
            $existing = get_page_by_path($tool['slug'], OBJECT, 'page');

            if ($existing) {
                $created[$key] = $existing->ID;
                continue;
            }

            // Create unique SEO content for this tool
            $content = $this->get_page_content($key, $tool);

            // Create the page
            $page_id = wp_insert_post(array(
                'post_title' => $tool['title'] . ' — Free Online Tool',
                'post_name' => $tool['slug'],
                'post_content' => $content,
                'post_status' => 'publish',
                'post_type' => 'page',
                'post_author' => 1,
                'comment_status' => 'closed',
                'ping_status' => 'closed',
            ));

            if ($page_id && !is_wp_error($page_id)) {
                $created[$key] = $page_id;
                update_option('qrendlesspro_page_' . $key, $page_id);
            }
        }

        return $created;
    }

    /**
     * Generate unique SEO content for each tool page.
     * This content is ORIGINAL to the WordPress site — not copied from qrendless.pro.
     * Each page gets 300+ words of unique content + FAQ + iframe.
     */
    private function get_page_content($key, $tool) {
        $iframe_url = esc_url($tool['url']);
        $title = esc_html($tool['title']);
        $icon = $tool['icon'];
        $desc = esc_html($tool['description']);

        // Each tool gets UNIQUE content written fresh for the WP plugin
        $content_data = $this->get_unique_content($key);

        $html = "<!-- QREndlessPro QR Tools: {$title} page -->\n";
        $html .= "<div class=\"qrendlesspro-tool-page\">\n\n";

        // H1
        $html .= "<h1>{$title}</h1>\n\n";

        // Intro paragraph
        $html .= "<p>{$content_data['intro']}</p>\n\n";

        // Tool iframe — 100% browser-based, loads from qrendless.pro
        $html .= "<div class=\"qrendlesspro-iframe-wrapper\">\n";
        $html .= "  <iframe \n";
        $html .= "    src=\"{$iframe_url}\" \n";
        $html .= "    title=\"{$title}\" \n";
        $html .= "    class=\"qrendlesspro-iframe\"\n";
        $html .= "    loading=\"lazy\"\n";
        $html .= "    referrerpolicy=\"strict-origin-when-cross-origin\"\n";
        $html .= "    allow=\"camera; clipboard-read; clipboard-write\"\n";
        $html .= "    sandbox=\"allow-scripts allow-same-origin allow-forms allow-popups allow-modals\"\n";
        $html .= "    style=\"width:100%;height:800px;border:0;\"\n";
        $html .= "  ></iframe>\n";
        $html .= "</div>\n\n";

        // Features section
        $html .= "<h2>Key Features</h2>\n";
        $html .= "<ul class=\"qrendlesspro-features\">\n";
        foreach ($content_data['features'] as $feature) {
            $html .= "  <li>" . esc_html($feature) . "</li>\n";
        }
        $html .= "</ul>\n\n";

        // Use cases
        $html .= "<h2>Popular Use Cases</h2>\n";
        $html .= "<ul class=\"qrendlesspro-usecases\">\n";
        foreach ($content_data['use_cases'] as $use_case) {
            $html .= "  <li>" . esc_html($use_case) . "</li>\n";
        }
        $html .= "</ul>\n\n";

        // FAQ
        $html .= "<h2>Frequently Asked Questions</h2>\n";
        $html .= "<div class=\"qrendlesspro-faq\">\n";
        foreach ($content_data['faq'] as $i => $faq) {
            $html .= "  <details class=\"qrendlesspro-faq-item\">\n";
            $html .= "    <summary>" . esc_html($faq['q']) . "</summary>\n";
            $html .= "    <p>" . esc_html($faq['a']) . "</p>\n";
            $html .= "  </details>\n";
        }
        $html .= "</div>\n\n";

        // Attribution — only shows if admin explicitly opts in (Guideline 10 compliance)
        if (get_option('qrendlesspro_show_credit') === 'yes') {
            $html .= "<div class=\"qrendlesspro-attribution\">\n";
            $html .= "  <p>QR tools powered by <a href=\"https://qrendless.pro\" target=\"_blank\" rel=\"noopener nofollow\">QREndlessPro</a> — 100% browser-based, no server processing.</p>\n";
            $html .= "</div>\n\n";
        }

        $html .= "</div>\n";

        return $html;
    }

    /**
     * Unique content for each tool — written fresh for the WordPress plugin.
     * NOT copied from qrendless.pro — original content for AdSense + SEO.
     */
    private function get_unique_content($key) {
        $content = array(
            'qr-generator' => array(
                'intro' => 'Create custom QR codes for any purpose — URLs, WiFi, contacts, payments, and 1,421+ other types. This free QR generator runs entirely in your browser with real-time preview, so your data never leaves your device. No registration, no watermarks, no limits.',
                'features' => array(
                    '1,421+ QR code types across 38 categories',
                    'Real-time preview as you type',
                    'Smart auto-detection of input type',
                    '7 export formats: PNG, SVG, PDF, JPG, WebP, EPS, Transparent PNG',
                    'Download all formats as ZIP in one click',
                    'Custom colors and logo overlay',
                    'Error correction levels L, M, Q, H',
                    'Works offline after page loads',
                ),
                'use_cases' => array(
                    'Business cards with vCard contact info',
                    'Restaurant menus with direct URL',
                    'Event tickets with check-in links',
                    'Product packaging with warranty info',
                    'WiFi sharing for guests and customers',
                    'UPI payment codes for merchants',
                    'Marketing campaigns with tracking URLs',
                ),
                'faq' => array(
                    array('q' => 'Is this QR generator free?', 'a' => 'Yes, completely free with no limits. Generate unlimited QR codes with no watermarks, no sign-up, and no premium tiers.'),
                    array('q' => 'Does it work offline?', 'a' => 'Once the page loads, the QR generator runs entirely in your browser. You can create QR codes without an internet connection.'),
                    array('q' => 'What image formats can I download?', 'a' => 'PNG, SVG, PDF, JPG, WebP, EPS, and Transparent PNG. You can download all formats at once as a ZIP archive.'),
                    array('q' => 'Can I add my logo to the QR code?', 'a' => 'Yes, you can upload a logo image to overlay on the QR code. The tool automatically adjusts error correction to maintain scannability.'),
                ),
            ),
            'bulk-qr' => array(
                'intro' => 'Generate thousands of QR codes at once from a CSV file or spreadsheet. Perfect for product labels, event badges, marketing campaigns, and inventory management. Upload your data, choose your settings, and download a ZIP archive or print-ready Grid PDF.',
                'features' => array(
                    'Generate up to 5,000 QR codes in one batch',
                    'Import from CSV with auto column mapping',
                    'Power Paste directly from spreadsheets',
                    'Grid PDF layouts: 3×3, 4×4, 5×5 for printing',
                    'ZIP archive with PNG, SVG, JPG, WebP',
                    'Smart filename templates with auto-numbering',
                    'Duplicate handling with repeat option',
                    'Error report CSV for troubleshooting',
                ),
                'use_cases' => array(
                    'Product labels for retail inventory',
                    'Event badges and name tags',
                    'Direct mail marketing campaigns',
                    'Warehouse asset tracking labels',
                    'Restaurant table QR codes',
                    'School and university ID cards',
                    'Healthcare patient identification',
                ),
                'faq' => array(
                    array('q' => 'How many QR codes can I generate at once?', 'a' => 'Up to 5,000 QR codes in a single batch. The tool processes them in your browser, so generation speed depends on your device.'),
                    array('q' => 'What file formats are supported for download?', 'a' => 'Each QR code can be downloaded as PNG, SVG, JPG, or WebP. The entire batch can be downloaded as a ZIP archive or as a print-ready Grid PDF.'),
                    array('q' => 'Can I import data from Excel?', 'a' => 'Yes, copy and paste directly from Excel or Google Sheets using the Power Paste feature. You can also upload a CSV file.'),
                    array('q' => 'Do I need to install any software?', 'a' => 'No, the bulk QR generator runs entirely in your browser. No downloads, no installations, no sign-up required.'),
                ),
            ),
            'qr-customize' => array(
                'intro' => 'Design QR codes that match your brand identity. Choose from 61 dot styles, 46 finder/eye patterns, 25 frame templates, gradient colors, and logo overlays. Every design choice is validated with a scannability score so your QR code always works.',
                'features' => array(
                    '61 dot styles — shape every pixel of the QR pattern',
                    '46 finder/eye patterns for corner customization',
                    '25 premium SVG frame templates',
                    'Gradient fills: linear, radial, and conic',
                    'Logo upload with Smart ECC H protection',
                    'Scannability Score (0–100%) with live feedback',
                    'Environment simulator for testing',
                    'Brand style templates for quick starts',
                ),
                'use_cases' => array(
                    'Brand identity QR codes with company colors',
                    'Marketing materials with custom frames',
                    'Product packaging with branded QR',
                    'Event badges with themed designs',
                    'Restaurant menus with logo overlay',
                    'Business cards with gradient styling',
                    'Social media campaign QR codes',
                ),
                'faq' => array(
                    array('q' => 'Will my customized QR code still scan?', 'a' => 'Yes, the tool includes a Scannability Score (0–100%) that updates in real-time. If your customization reduces scannability, the tool will warn you and suggest fixes.'),
                    array('q' => 'Can I add my company logo?', 'a' => 'Yes, upload any image (PNG, JPG, SVG) and the tool will overlay it on the QR code while automatically increasing error correction to maintain scannability.'),
                    array('q' => 'Are the frame templates free?', 'a' => 'Yes, all 25 frame templates are included for free. No premium tiers, no watermarks.'),
                    array('q' => 'Can I use gradient colors?', 'a' => 'Yes, the tool supports linear, radial, and conic gradients with any color combination.'),
                ),
            ),
            'qr-scanner' => array(
                'intro' => 'Scan QR codes and barcodes from your camera or uploaded images. This free scanner supports 13+ barcode formats including QR, EAN-13, UPC-A, Code 128, Data Matrix, and Aztec. All scanning happens in your browser — no data is uploaded.',
                'features' => array(
                    'Camera scanning at 30fps with bounding box overlays',
                    'Image upload — drag and drop or file select',
                    'Bulk scanning up to 100 images at once',
                    '13+ barcode formats auto-detected',
                    'Triple-engine decoding for maximum reliability',
                    'Torch toggle for low-light scanning',
                    'CSV and JSON export with UTF-8 BOM',
                    'PII masking for privacy protection',
                ),
                'use_cases' => array(
                    'Retail inventory management',
                    'Event ticket validation',
                    'Product verification and authentication',
                    'Warehouse asset tracking',
                    'Contactless menu access',
                    'Shipping label scanning',
                    'Laboratory sample tracking',
                ),
                'faq' => array(
                    array('q' => 'Does the scanner work without internet?', 'a' => 'Once the page loads, the scanner runs entirely in your browser. Camera scanning works offline. Image scanning also works offline.'),
                    array('q' => 'What barcode formats are supported?', 'a' => 'QR, Data Matrix, Aztec, PDF417, EAN-13, EAN-8, UPC-A, UPC-E, Code 128, Code 39, Code 93, Codabar, and ITF.'),
                    array('q' => 'Can I scan multiple QR codes at once?', 'a' => 'Yes, the bulk scanning feature supports up to 100 images in a single upload. Results are exported as CSV or JSON.'),
                    array('q' => 'Is my scanned data private?', 'a' => 'Yes, all scanning happens in your browser. No scanned data is sent to any server. Sensitive information is automatically masked in results.'),
                ),
            ),
            'qr-enhancer' => array(
                'intro' => 'Fix blurry, damaged, or low-resolution QR codes. This free enhancer sharpens QR patterns, upscales to 4K resolution, repairs damage with ECC Level H error correction, and removes backgrounds. Perfect for rescuing QR codes from old photos or screenshots.',
                'features' => array(
                    'Sharpen — forces pure black and white, strips JPEG artifacts',
                    'Upscale — 2× to 8× resolution boost for printing',
                    'Repair — ECC Level H (30% damage recovery)',
                    'All-in-one enhancement with a single click',
                    '7 download formats: PNG, SVG, PDF, JPG, WebP, EPS, Transparent PNG',
                    'Bulk ZIP export up to 500 codes',
                    'Quiet zone injection for scannability',
                    'Logo removal for clean QR codes',
                ),
                'use_cases' => array(
                    'Fixing blurry QR codes from screenshots',
                    'Upscaling small QR codes for large prints',
                    'Repairing damaged QR codes from photos',
                    'Removing backgrounds for transparent PNG',
                    'Preparing QR codes for high-DPI printing',
                    'Cleaning up QR codes for professional use',
                    'Rescuing old marketing materials',
                ),
                'faq' => array(
                    array('q' => 'Can the enhancer fix any QR code?', 'a' => 'It works best with QR codes that are blurry, low-resolution, or have JPEG artifacts. Extremely damaged QR codes may not be fully recoverable.'),
                    array('q' => 'What resolution can I upscale to?', 'a' => 'You can upscale from 2× to 8× the original resolution, up to 4K (3840px). This is ideal for large-format printing.'),
                    array('q' => 'Does enhancement happen in my browser?', 'a' => 'Yes, all processing is 100% browser-based. Your QR code images are never uploaded to any server.'),
                    array('q' => 'Can I enhance multiple QR codes at once?', 'a' => 'Yes, the bulk enhancement feature supports up to 500 QR codes in a single batch, exported as a ZIP archive.'),
                ),
            ),
            'qr-decoder' => array(
                'intro' => 'Decode any QR code or barcode into structured data. This free decoder reads QR codes, Data Matrix, Aztec, and 11+ barcode formats, then converts the decoded content to 9 programming formats including JSON, Python, JavaScript, SVG, and HTML.',
                'features' => array(
                    'Decode QR, Data Matrix, Aztec, PDF417, and 10+ formats',
                    'Convert decoded content to 9 code formats',
                    'Deep vCard, WiFi, and URL parsing',
                    'WASM-powered ZXing decoding engine',
                    'Auto content type detection (URL, email, phone, WiFi)',
                    '100% browser-based — data never leaves device',
                    'Security sanitization of decoded output',
                    'Raw byte view for advanced debugging',
                ),
                'use_cases' => array(
                    'Extracting data from QR codes for databases',
                    'Converting QR codes to JSON for API integration',
                    'Generating Python code from QR data',
                    'Creating SVG versions of decoded content',
                    'Debugging broken or malformed QR codes',
                    'Extracting vCard contacts from QR codes',
                    'Parsing WiFi credentials from QR codes',
                ),
                'faq' => array(
                    array('q' => 'What code formats can I export to?', 'a' => 'JSON, Python, JavaScript, SVG, HTML, CSS, Markdown, Base64, and Raw text. Each format is properly formatted and syntax-highlighted.'),
                    array('q' => 'Can it decode barcodes other than QR?', 'a' => 'Yes, it supports Data Matrix, Aztec, PDF417, EAN-13, EAN-8, UPC-A, UPC-E, Code 128, Code 39, Code 93, Codabar, and ITF.'),
                    array('q' => 'Is the decoded data safe?', 'a' => 'Yes, all decoding happens in your browser. The tool also sanitizes output to prevent XSS and injection attacks in the exported code.'),
                    array('q' => 'Can it parse structured data like vCard?', 'a' => 'Yes, the decoder has deep parsing for vCard contacts, WiFi credentials, calendar events, and URLs. Structured fields are extracted and organized.'),
                ),
            ),
        );

        return $content[$key] ?? $content['qr-generator'];
    }

    /**
     * Delete all tool pages (used in uninstall if opted in).
     */
    public function delete_pages() {
        $pages = get_option('qrendlesspro_pages', array());

        foreach ($pages as $key => $page_id) {
            if ($page_id) {
                wp_delete_post($page_id, true);
            }
            delete_option('qrendlesspro_page_' . $key);
        }

        delete_option('qrendlesspro_pages');
    }
}
