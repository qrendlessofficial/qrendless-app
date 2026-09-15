/* QREndlessPro QR Tools — Block Editor Script
 * Registers 6 custom blocks in the Gutenberg editor
 * Version: 1.0.0
 */

( function( wp ) {
  var registerBlockType = wp.blocks.registerBlockType;
  var el = wp.element.createElement;
  var useBlockProps = wp.blockEditor.useBlockProps;

  var tools = [
    { key: 'qr_generator', title: 'QR Generator', icon: '📊', desc: 'Create QR codes for 1,421+ types' },
    { key: 'qr_bulk', title: 'Bulk QR Generator', icon: '📦', desc: 'Generate up to 5,000 QR codes at once' },
    { key: 'qr_customize', title: 'QR Customizer', icon: '🎨', desc: 'Design QR codes with brand styling' },
    { key: 'qr_scanner', title: 'QR Scanner', icon: '📷', desc: 'Scan QR codes from camera or images' },
    { key: 'qr_enhancer', title: 'QR Enhancer', icon: '✨', desc: 'Fix blurry QR codes, upscale to 4K' },
    { key: 'qr_decoder', title: 'QR Decoder', icon: '🔍', desc: 'Decode QR codes to 9 code formats' },
  ];

  tools.forEach( function( tool ) {
    registerBlockType( 'qrendlesspro/' + tool.key, {
      title: tool.title,
      icon: tool.icon,
      category: 'qrendlesspro',
      attributes: {
        height: {
          type: 'string',
          default: '800px',
        },
      },
      edit: function( props ) {
        var blockProps = useBlockProps();
        return el( 'div', blockProps,
          el( 'div', {
            style: {
              padding: '2rem',
              textAlign: 'center',
              background: '#f8f9fa',
              borderRadius: '12px',
              border: '2px dashed #7c3aed',
            }
          },
            el( 'span', { style: { fontSize: '2rem' } }, tool.icon ),
            el( 'p', null, tool.title + ' — ' + tool.desc ),
            el( 'p', { style: { fontSize: '0.8rem', color: '#64748b' } },
              'Interactive tool will appear here on the live page.'
            )
          )
        );
      },
      save: function() {
        return null; // Dynamic block — rendered server-side
      },
    } );
  } );

  // Register block category
  wp.blocks.registerBlockType;
} )( window.wp );
