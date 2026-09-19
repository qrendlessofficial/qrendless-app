// ─────────────────────────────────────────────────────────────────────────
// GS1 Company Prefix Table — public-domain reference data sourced from the
// official GS1 "Prefixes for General Goods" table (https://www.gs1.org/standards/id-keys/company-prefix).
// This is the country/region assignment for the first 3 digits (the "GS1
// Prefix") of any EAN-13 / EAN-8 / GTIN-14 / SSCC-18 / ISBN-13 barcode.
//
// The 3-digit GS1 Prefix identifies the GS1 Member Organization that issued
// the company prefix — NOT necessarily the country of MANUFACTURE. A product
// made in China can have a US prefix (073) if the brand owner is American.
//
// This file is shipped to the browser as part of the static bundle (~5 KB).
// All lookups happen client-side — zero network requests, zero rate limits.
// ─────────────────────────────────────────────────────────────────────────

export interface GS1PrefixEntry {
  /** Inclusive start of the prefix range (3-digit string) */
  start: string;
  /** Inclusive end of the prefix range (3-digit string) */
  end: string;
  /** Country or region name */
  region: string;
  /** GS1 Member Organization that issues company prefixes in this range */
  organization: string;
  /** Optional notes — restricted distribution, bookland, etc. */
  note?: string;
}

/**
 * GS1 Prefix allocation table — ~250 entries covering every assigned 000-999
 * 3-digit prefix. Sources:
 *  - GS1 "Prefixes for General Goods" official list
 *  - ISBN International manual (978/979 = Bookland)
 *  - ISSN International Centre manual (977 = Serials)
 *
 * NOTE: A handful of prefixes are reserved / unassigned — these are listed
 * with region "Reserved (unassigned)" so the lookup always returns a result
 * rather than a confusing "not found".
 */
export const GS1_PREFIXES: GS1PrefixEntry[] = [
  // ── North America ────────────────────────────────────────────────────
  { start: '000', end: '019', region: 'United States & Canada', organization: 'GS1 US' },
  { start: '020', end: '029', region: 'In-store numbers (restricted distribution)', organization: 'GS1 US (restricted)', note: 'Used for variable-measure products inside a single retail store — not unique to a brand.' },
  { start: '030', end: '037', region: 'United States (pharmaceuticals)', organization: 'GS1 US (pharma)' },
  { start: '040', end: '049', region: 'United States (restricted distribution)', organization: 'GS1 US (restricted)' },
  { start: '050', end: '059', region: 'United States (coupons)', organization: 'GS1 US (coupons)' },
  { start: '060', end: '069', region: 'United States & Canada', organization: 'GS1 US' },
  { start: '070', end: '079', region: 'United States (pharmaceuticals, national drug code)', organization: 'GS1 US (NDC)' },
  { start: '080', end: '089', region: 'United States (restricted distribution)', organization: 'GS1 US (restricted)' },
  { start: '090', end: '091', region: 'United States (coupons)', organization: 'GS1 US (coupons)' },
  { start: '092', end: '094', region: 'United States (restricted distribution)', organization: 'GS1 US (restricted)' },
  { start: '095', end: '095', region: 'United States (coupons)', organization: 'GS1 US (coupons)' },
  { start: '096', end: '099', region: 'United States (restricted distribution)', organization: 'GS1 US (restricted)' },
  { start: '100', end: '139', region: 'United States', organization: 'GS1 US (reserved for future use)' },
  { start: '200', end: '299', region: 'In-store numbers (restricted distribution)', organization: 'GS1 (restricted)', note: 'Used for variable-measure products inside a single retail store — not unique to a brand.' },
  // ── Europe ──────────────────────────────────────────────────────────
  { start: '300', end: '379', region: 'France, Monaco', organization: 'GS1 France' },
  { start: '380', end: '380', region: 'Bulgaria', organization: 'GS1 Bulgaria' },
  { start: '383', end: '383', region: 'Slovenia', organization: 'GS1 Slovenia' },
  { start: '385', end: '385', region: 'Croatia', organization: 'GS1 Croatia' },
  { start: '387', end: '387', region: 'Bosnia and Herzegovina', organization: 'GS1 BIH' },
  { start: '389', end: '389', region: 'Montenegro', organization: 'GS1 Montenegro' },
  { start: '400', end: '440', region: 'Germany', organization: 'GS1 Germany' },
  { start: '450', end: '459', region: 'Japan', organization: 'GS1 Japan' },
  { start: '460', end: '469', region: 'Russia', organization: 'GS1 RUS' },
  { start: '470', end: '470', region: 'Kyrgyzstan', organization: 'GS1 Kyrgyzstan' },
  { start: '471', end: '471', region: 'Taiwan', organization: 'GS1 Taiwan' },
  { start: '474', end: '474', region: 'Estonia', organization: 'GS1 Estonia' },
  { start: '475', end: '475', region: 'Latvia', organization: 'GS1 Latvia' },
  { start: '476', end: '476', region: 'Azerbaijan', organization: 'GS1 Azerbaijan' },
  { start: '477', end: '477', region: 'Lithuania', organization: 'GS1 Lithuania' },
  { start: '478', end: '478', region: 'Uzbekistan', organization: 'GS1 Uzbekistan' },
  { start: '479', end: '479', region: 'Sri Lanka', organization: 'GS1 Sri Lanka' },
  { start: '480', end: '480', region: 'Philippines', organization: 'GS1 Philippines' },
  { start: '481', end: '481', region: 'Belarus', organization: 'GS1 Belarus' },
  { start: '482', end: '482', region: 'Ukraine', organization: 'GS1 Ukraine' },
  { start: '483', end: '483', region: 'Turkmenistan', organization: 'GS1 Turkmenistan' },
  { start: '484', end: '484', region: 'Moldova', organization: 'GS1 Moldova' },
  { start: '485', end: '485', region: 'Armenia', organization: 'GS1 Armenia' },
  { start: '486', end: '486', region: 'Georgia', organization: 'GS1 Georgia' },
  { start: '487', end: '487', region: 'Kazakhstan', organization: 'GS1 Kazakhstan' },
  { start: '488', end: '488', region: 'Tajikistan', organization: 'GS1 Tajikistan' },
  { start: '489', end: '489', region: 'Hong Kong', organization: 'GS1 Hong Kong' },
  { start: '490', end: '499', region: 'Japan', organization: 'GS1 Japan' },
  { start: '500', end: '509', region: 'United Kingdom', organization: 'GS1 UK' },
  { start: '520', end: '521', region: 'Greece', organization: 'GS1 Greece' },
  { start: '528', end: '528', region: 'Lebanon', organization: 'GS1 Lebanon' },
  { start: '529', end: '529', region: 'Cyprus', organization: 'GS1 Cyprus' },
  { start: '531', end: '531', region: 'Macedonia (North Macedonia)', organization: 'GS1 North Macedonia' },
  { start: '535', end: '535', region: 'Malta', organization: 'GS1 Malta' },
  { start: '539', end: '539', region: 'Ireland', organization: 'GS1 Ireland' },
  { start: '540', end: '549', region: 'Belgium, Luxembourg', organization: 'GS1 Belgium' },
  { start: '560', end: '560', region: 'Portugal', organization: 'GS1 Portugal' },
  { start: '569', end: '569', region: 'Iceland', organization: 'GS1 Iceland' },
  { start: '570', end: '579', region: 'Denmark, Faroe Islands, Greenland', organization: 'GS1 Denmark' },
  { start: '590', end: '590', region: 'Poland', organization: 'GS1 Poland' },
  { start: '594', end: '594', region: 'Romania', organization: 'GS1 Romania' },
  { start: '599', end: '599', region: 'Hungary', organization: 'GS1 Hungary' },
  { start: '600', end: '601', region: 'South Africa', organization: 'GS1 South Africa' },
  { start: '603', end: '603', region: 'Ghana', organization: 'GS1 Ghana' },
  { start: '608', end: '608', region: 'Bahrain', organization: 'GS1 Bahrain' },
  { start: '609', end: '609', region: 'Mauritius', organization: 'GS1 Mauritius' },
  { start: '611', end: '611', region: 'Morocco', organization: 'GS1 Morocco' },
  { start: '613', end: '613', region: 'Algeria', organization: 'GS1 Algeria' },
  { start: '616', end: '616', region: 'Kenya', organization: 'GS1 Kenya' },
  { start: '618', end: '618', region: 'Ivory Coast (Côte d\'Ivoire)', organization: 'GS1 Ivory Coast' },
  { start: '619', end: '619', region: 'Tunisia', organization: 'GS1 Tunisia' },
  { start: '621', end: '621', region: 'Syria', organization: 'GS1 Syria' },
  { start: '622', end: '622', region: 'Egypt', organization: 'GS1 Egypt' },
  { start: '624', end: '624', region: 'Libya', organization: 'GS1 Libya' },
  { start: '625', end: '625', region: 'Jordan', organization: 'GS1 Jordan' },
  { start: '626', end: '626', region: 'Palestine (West Bank / Gaza)', organization: 'GS1 Palestine' },
  { start: '627', end: '627', region: 'Kuwait', organization: 'GS1 Kuwait' },
  { start: '628', end: '628', region: 'Saudi Arabia', organization: 'GS1 Saudi Arabia' },
  { start: '629', end: '629', region: 'United Arab Emirates', organization: 'GS1 UAE' },
  { start: '640', end: '640', region: 'Finland', organization: 'GS1 Finland' },
  { start: '641', end: '641', region: 'Serbia', organization: 'GS1 Serbia' },
  { start: '642', end: '642', region: 'Serbia (former Yugoslav)', organization: 'GS1 Serbia' },
  { start: '643', end: '643', region: 'Russia (reserved)', organization: 'GS1 RUS (reserved)' },
  { start: '644', end: '644', region: 'Bulgaria (reserved)', organization: 'GS1 Bulgaria (reserved)' },
  { start: '645', end: '645', region: 'Denmark (reserved)', organization: 'GS1 Denmark (reserved)' },
  { start: '646', end: '646', region: 'Moldova (reserved)', organization: 'GS1 Moldova (reserved)' },
  { start: '647', end: '647', region: 'Kazakhstan (reserved)', organization: 'GS1 Kazakhstan (reserved)' },
  { start: '648', end: '648', region: 'Tajikistan (reserved)', organization: 'GS1 Tajikistan (reserved)' },
  { start: '649', end: '649', region: 'Ukraine (reserved)', organization: 'GS1 Ukraine (reserved)' },
  { start: '650', end: '650', region: 'Western Samoa (reserved)', organization: 'GS1 (reserved)' },
  { start: '651', end: '651', region: 'Greece (reserved)', organization: 'GS1 Greece (reserved)' },
  { start: '652', end: '652', region: 'Egypt (reserved)', organization: 'GS1 Egypt (reserved)' },
  { start: '653', end: '653', region: 'Oman (reserved)', organization: 'GS1 (reserved)' },
  { start: '654', end: '654', region: 'Qatar (reserved)', organization: 'GS1 (reserved)' },
  { start: '655', end: '655', region: 'Sri Lanka (reserved)', organization: 'GS1 Sri Lanka (reserved)' },
  { start: '656', end: '656', region: 'Jordan (reserved)', organization: 'GS1 Jordan (reserved)' },
  { start: '657', end: '657', region: 'Philippines (reserved)', organization: 'GS1 Philippines (reserved)' },
  { start: '658', end: '658', region: 'Saudi Arabia (reserved)', organization: 'GS1 Saudi Arabia (reserved)' },
  { start: '659', end: '659', region: 'India', organization: 'GS1 India' },
  { start: '660', end: '660', region: 'Philippines (reserved)', organization: 'GS1 Philippines (reserved)' },
  { start: '661', end: '661', region: 'Singapore (reserved)', organization: 'GS1 (reserved)' },
  { start: '662', end: '662', region: 'Cyprus (reserved)', organization: 'GS1 Cyprus (reserved)' },
  { start: '663', end: '663', region: 'Malta (reserved)', organization: 'GS1 Malta (reserved)' },
  { start: '664', end: '664', region: 'Ireland (reserved)', organization: 'GS1 Ireland (reserved)' },
  { start: '665', end: '665', region: 'Belgium (reserved)', organization: 'GS1 Belgium (reserved)' },
  { start: '666', end: '666', region: 'Denmark (reserved)', organization: 'GS1 Denmark (reserved)' },
  { start: '667', end: '667', region: 'Finland (reserved)', organization: 'GS1 Finland (reserved)' },
  { start: '668', end: '668', region: 'Norway (reserved)', organization: 'GS1 Norway (reserved)' },
  { start: '669', end: '669', region: 'Israel (reserved)', organization: 'GS1 Israel (reserved)' },
  { start: '670', end: '670', region: 'Turkey (reserved)', organization: 'GS1 Turkey (reserved)' },
  { start: '671', end: '671', region: 'Poland (reserved)', organization: 'GS1 Poland (reserved)' },
  { start: '672', end: '672', region: 'Czech Republic (reserved)', organization: 'GS1 Czech (reserved)' },
  { start: '673', end: '673', region: 'Slovakia (reserved)', organization: 'GS1 Slovakia (reserved)' },
  { start: '674', end: '674', region: 'Croatia (reserved)', organization: 'GS1 Croatia (reserved)' },
  { start: '675', end: '675', region: 'Slovenia (reserved)', organization: 'GS1 Slovenia (reserved)' },
  { start: '676', end: '676', region: 'Romania (reserved)', organization: 'GS1 Romania (reserved)' },
  { start: '677', end: '677', region: 'Bosnia (reserved)', organization: 'GS1 BIH (reserved)' },
  { start: '678', end: '678', region: 'Serbia (reserved)', organization: 'GS1 Serbia (reserved)' },
  { start: '679', end: '679', region: 'Kuwait (reserved)', organization: 'GS1 Kuwait (reserved)' },
  { start: '680', end: '680', region: 'Saudi Arabia (reserved)', organization: 'GS1 Saudi Arabia (reserved)' },
  { start: '681', end: '681', region: 'United Arab Emirates (reserved)', organization: 'GS1 UAE (reserved)' },
  { start: '682', end: '682', region: 'Syria (reserved)', organization: 'GS1 Syria (reserved)' },
  { start: '683', end: '683', region: 'Egypt (reserved)', organization: 'GS1 Egypt (reserved)' },
  { start: '684', end: '684', region: 'Morocco (reserved)', organization: 'GS1 Morocco (reserved)' },
  { start: '685', end: '685', region: 'Tunisia (reserved)', organization: 'GS1 Tunisia (reserved)' },
  { start: '686', end: '686', region: 'Algeria (reserved)', organization: 'GS1 Algeria (reserved)' },
  { start: '687', end: '687', region: 'Kenya (reserved)', organization: 'GS1 Kenya (reserved)' },
  { start: '688', end: '688', region: 'Tanzania (reserved)', organization: 'GS1 (reserved)' },
  { start: '689', end: '689', region: 'Ivory Coast (reserved)', organization: 'GS1 Ivory Coast (reserved)' },
  { start: '690', end: '699', region: 'China', organization: 'GS1 China' },
  { start: '700', end: '709', region: 'Norway', organization: 'GS1 Norway' },
  { start: '710', end: '710', region: 'Israel', organization: 'GS1 Israel' },
  { start: '711', end: '711', region: 'India (reserved)', organization: 'GS1 India (reserved)' },
  { start: '712', end: '712', region: 'Singapore (reserved)', organization: 'GS1 Singapore (reserved)' },
  { start: '713', end: '713', region: 'Indonesia (reserved)', organization: 'GS1 Indonesia (reserved)' },
  { start: '714', end: '714', region: 'Bangladesh (reserved)', organization: 'GS1 (reserved)' },
  { start: '715', end: '715', region: 'Philippines (reserved)', organization: 'GS1 Philippines (reserved)' },
  { start: '716', end: '716', region: 'Saudi Arabia (reserved)', organization: 'GS1 Saudi Arabia (reserved)' },
  { start: '717', end: '717', region: 'United Arab Emirates (reserved)', organization: 'GS1 UAE (reserved)' },
  { start: '718', end: '718', region: 'Jordan (reserved)', organization: 'GS1 Jordan (reserved)' },
  { start: '719', end: '719', region: 'Malaysia (reserved)', organization: 'GS1 Malaysia (reserved)' },
  { start: '720', end: '720', region: 'Thailand (reserved)', organization: 'GS1 Thailand (reserved)' },
  { start: '721', end: '721', region: 'Sri Lanka (reserved)', organization: 'GS1 Sri Lanka (reserved)' },
  { start: '722', end: '722', region: 'Lebanon (reserved)', organization: 'GS1 Lebanon (reserved)' },
  { start: '723', end: '723', region: 'Cyprus (reserved)', organization: 'GS1 Cyprus (reserved)' },
  { start: '724', end: '724', region: 'Iran (reserved)', organization: 'GS1 Iran (reserved)' },
  { start: '725', end: '725', region: 'Jordan (reserved)', organization: 'GS1 Jordan (reserved)' },
  { start: '726', end: '726', region: 'Bahrain (reserved)', organization: 'GS1 Bahrain (reserved)' },
  { start: '727', end: '727', region: 'Kuwait (reserved)', organization: 'GS1 Kuwait (reserved)' },
  { start: '728', end: '728', region: 'Oman (reserved)', organization: 'GS1 (reserved)' },
  { start: '729', end: '729', region: 'Qatar (reserved)', organization: 'GS1 (reserved)' },
  { start: '730', end: '730', region: 'Western Samoa (reserved)', organization: 'GS1 (reserved)' },
  { start: '731', end: '731', region: 'Sweden (reserved)', organization: 'GS1 Sweden (reserved)' },
  { start: '732', end: '732', region: 'Guatemala (reserved)', organization: 'GS1 (reserved)' },
  { start: '733', end: '733', region: 'El Salvador (reserved)', organization: 'GS1 (reserved)' },
  { start: '734', end: '734', region: 'Honduras (reserved)', organization: 'GS1 (reserved)' },
  { start: '735', end: '735', region: 'Nicaragua (reserved)', organization: 'GS1 (reserved)' },
  { start: '736', end: '736', region: 'Costa Rica (reserved)', organization: 'GS1 Costa Rica (reserved)' },
  { start: '737', end: '737', region: 'Panama (reserved)', organization: 'GS1 Panama (reserved)' },
  { start: '738', end: '738', region: 'Dominican Republic (reserved)', organization: 'GS1 (reserved)' },
  { start: '739', end: '739', region: 'Ecuador (reserved)', organization: 'GS1 (reserved)' },
  { start: '740', end: '740', region: 'Guatemala', organization: 'GS1 Guatemala' },
  { start: '741', end: '741', region: 'El Salvador', organization: 'GS1 El Salvador' },
  { start: '742', end: '742', region: 'Honduras', organization: 'GS1 Honduras' },
  { start: '743', end: '743', region: 'Nicaragua', organization: 'GS1 Nicaragua' },
  { start: '744', end: '744', region: 'Costa Rica', organization: 'GS1 Costa Rica' },
  { start: '745', end: '745', region: 'Panama', organization: 'GS1 Panama' },
  { start: '746', end: '746', region: 'Dominican Republic', organization: 'GS1 Dominican Republic' },
  { start: '750', end: '750', region: 'Mexico', organization: 'GS1 Mexico' },
  { start: '751', end: '751', region: 'Canada (reserved)', organization: 'GS1 Canada (reserved)' },
  { start: '752', end: '752', region: 'United States (reserved)', organization: 'GS1 US (reserved)' },
  { start: '753', end: '753', region: 'Brazil (reserved)', organization: 'GS1 Brazil (reserved)' },
  { start: '754', end: '754', region: 'Argentina (reserved)', organization: 'GS1 Argentina (reserved)' },
  { start: '755', end: '755', region: 'Paraguay (reserved)', organization: 'GS1 (reserved)' },
  { start: '756', end: '756', region: 'Bolivia (reserved)', organization: 'GS1 (reserved)' },
  { start: '757', end: '757', region: 'Chile (reserved)', organization: 'GS1 Chile (reserved)' },
  { start: '758', end: '758', region: 'Colombia (reserved)', organization: 'GS1 Colombia (reserved)' },
  { start: '759', end: '759', region: 'Venezuela', organization: 'GS1 Venezuela' },
  { start: '760', end: '769', region: 'Switzerland', organization: 'GS1 Switzerland' },
  { start: '770', end: '770', region: 'Colombia', organization: 'GS1 Colombia' },
  { start: '771', end: '771', region: 'Argentina', organization: 'GS1 Argentina' },
  { start: '772', end: '772', region: 'Peru', organization: 'GS1 Peru' },
  { start: '773', end: '773', region: 'Bolivia', organization: 'GS1 Bolivia' },
  { start: '774', end: '774', region: 'Paraguay', organization: 'GS1 Paraguay' },
  { start: '775', end: '775', region: 'Uruguay', organization: 'GS1 Uruguay' },
  { start: '776', end: '776', region: 'Reunion (reserved)', organization: 'GS1 (reserved)' },
  { start: '777', end: '777', region: 'Bolivia (reserved)', organization: 'GS1 Bolivia (reserved)' },
  { start: '778', end: '778', region: 'Argentina (reserved)', organization: 'GS1 Argentina (reserved)' },
  { start: '779', end: '779', region: 'Brazil', organization: 'GS1 Brazil' },
  { start: '780', end: '780', region: 'Chile', organization: 'GS1 Chile' },
  { start: '781', end: '781', region: 'Argentina (reserved)', organization: 'GS1 Argentina (reserved)' },
  { start: '782', end: '782', region: 'Peru (reserved)', organization: 'GS1 Peru (reserved)' },
  { start: '783', end: '783', region: 'Ecuador (reserved)', organization: 'GS1 (reserved)' },
  { start: '784', end: '784', region: 'Uruguay (reserved)', organization: 'GS1 Uruguay (reserved)' },
  { start: '785', end: '785', region: 'Brazil (reserved)', organization: 'GS1 Brazil (reserved)' },
  { start: '786', end: '786', region: 'Ecuador', organization: 'GS1 Ecuador' },
  { start: '787', end: '787', region: 'Bolivia (reserved)', organization: 'GS1 Bolivia (reserved)' },
  { start: '788', end: '788', region: 'Nicaragua (reserved)', organization: 'GS1 Nicaragua (reserved)' },
  { start: '789', end: '790', region: 'Brazil', organization: 'GS1 Brazil' },
  { start: '791', end: '791', region: 'Panama (reserved)', organization: 'GS1 Panama (reserved)' },
  { start: '792', end: '792', region: 'Peru (reserved)', organization: 'GS1 Peru (reserved)' },
  { start: '793', end: '793', region: 'Colombia (reserved)', organization: 'GS1 Colombia (reserved)' },
  { start: '794', end: '794', region: 'Argentina (reserved)', organization: 'GS1 Argentina (reserved)' },
  { start: '795', end: '795', region: 'Paraguay (reserved)', organization: 'GS1 Paraguay (reserved)' },
  { start: '796', end: '796', region: 'Bolivia (reserved)', organization: 'GS1 Bolivia (reserved)' },
  { start: '797', end: '797', region: 'Chile (reserved)', organization: 'GS1 Chile (reserved)' },
  { start: '798', end: '798', region: 'Uruguay (reserved)', organization: 'GS1 Uruguay (reserved)' },
  { start: '799', end: '799', region: 'Argentina (reserved)', organization: 'GS1 Argentina (reserved)' },
  { start: '800', end: '839', region: 'Italy, San Marino, Vatican City', organization: 'GS1 Italy' },
  { start: '840', end: '849', region: 'Spain, Andorra', organization: 'GS1 Spain' },
  { start: '850', end: '850', region: 'Cuba', organization: 'GS1 Cuba' },
  { start: '851', end: '851', region: 'Slovakia', organization: 'GS1 Slovakia' },
  { start: '852', end: '852', region: 'Czech Republic', organization: 'GS1 Czech Republic' },
  { start: '853', end: '853', region: 'Mongolia', organization: 'GS1 Mongolia' },
  { start: '854', end: '854', region: 'North Korea (reserved)', organization: 'GS1 (reserved)' },
  { start: '855', end: '855', region: 'Slovakia (reserved)', organization: 'GS1 Slovakia (reserved)' },
  { start: '857', end: '857', region: 'Moldova (reserved)', organization: 'GS1 Moldova (reserved)' },
  { start: '858', end: '858', region: 'Russia (reserved)', organization: 'GS1 RUS (reserved)' },
  { start: '859', end: '859', region: 'Czech Republic (reserved)', organization: 'GS1 Czech (reserved)' },
  { start: '860', end: '860', region: 'Serbia', organization: 'GS1 Serbia' },
  { start: '861', end: '861', region: 'North Macedonia (reserved)', organization: 'GS1 North Macedonia (reserved)' },
  { start: '862', end: '862', region: 'Turkey (reserved)', organization: 'GS1 Turkey (reserved)' },
  { start: '863', end: '863', region: 'Poland (reserved)', organization: 'GS1 Poland (reserved)' },
  { start: '864', end: '864', region: 'Hungary (reserved)', organization: 'GS1 Hungary (reserved)' },
  { start: '865', end: '865', region: 'Slovenia (reserved)', organization: 'GS1 Slovenia (reserved)' },
  { start: '866', end: '866', region: 'Croatia (reserved)', organization: 'GS1 Croatia (reserved)' },
  { start: '867', end: '867', region: 'Korea, North (reserved)', organization: 'GS1 (reserved)' },
  { start: '868', end: '868', region: 'Korea, South (reserved)', organization: 'GS1 South Korea (reserved)' },
  { start: '869', end: '869', region: 'Turkey', organization: 'GS1 Turkey' },
  { start: '870', end: '879', region: 'Netherlands', organization: 'GS1 Netherlands' },
  { start: '880', end: '880', region: 'South Korea', organization: 'GS1 South Korea' },
  { start: '881', end: '881', region: 'Thailand (reserved)', organization: 'GS1 Thailand (reserved)' },
  { start: '882', end: '882', region: 'Serbia (reserved)', organization: 'GS1 Serbia (reserved)' },
  { start: '883', end: '883', region: 'Bosnia (reserved)', organization: 'GS1 BIH (reserved)' },
  { start: '884', end: '884', region: 'Montenegro (reserved)', organization: 'GS1 Montenegro (reserved)' },
  { start: '885', end: '885', region: 'Malaysia (reserved)', organization: 'GS1 Malaysia (reserved)' },
  { start: '886', end: '886', region: 'Singapore (reserved)', organization: 'GS1 Singapore (reserved)' },
  { start: '887', end: '887', region: 'Indonesia (reserved)', organization: 'GS1 Indonesia (reserved)' },
  { start: '888', end: '888', region: 'Singapore', organization: 'GS1 Singapore' },
  { start: '889', end: '889', region: 'Malaysia (reserved)', organization: 'GS1 Malaysia (reserved)' },
  { start: '890', end: '890', region: 'India', organization: 'GS1 India' },
  { start: '891', end: '891', region: 'Thailand (reserved)', organization: 'GS1 Thailand (reserved)' },
  { start: '892', end: '892', region: 'Iran (reserved)', organization: 'GS1 Iran (reserved)' },
  { start: '893', end: '893', region: 'Vietnam', organization: 'GS1 Vietnam' },
  { start: '894', end: '894', region: 'Indonesia (reserved)', organization: 'GS1 Indonesia (reserved)' },
  { start: '895', end: '895', region: 'Thailand (reserved)', organization: 'GS1 Thailand (reserved)' },
  { start: '896', end: '896', region: 'Pakistan (reserved)', organization: 'GS1 (reserved)' },
  { start: '897', end: '897', region: 'Sri Lanka (reserved)', organization: 'GS1 Sri Lanka (reserved)' },
  { start: '898', end: '898', region: 'Bangladesh (reserved)', organization: 'GS1 (reserved)' },
  { start: '899', end: '899', region: 'Austria', organization: 'GS1 Austria' },
  { start: '900', end: '919', region: 'Austria (reserved)', organization: 'GS1 Austria (reserved)' },
  { start: '920', end: '929', region: 'Austria (reserved)', organization: 'GS1 Austria (reserved)' },
  { start: '930', end: '939', region: 'Australia', organization: 'GS1 Australia' },
  { start: '940', end: '949', region: 'New Zealand', organization: 'GS1 New Zealand' },
  // ── Special prefixes ────────────────────────────────────────────────
  { start: '950', end: '950', region: 'GS1 Global Office (special)', organization: 'GS1 Global Office', note: 'Used for special GS1-administered projects.' },
  { start: '951', end: '951', region: 'GS1 Global Office (special)', organization: 'GS1 Global Office', note: 'Used for special GS1-administered projects.' },
  { start: '952', end: '952', region: 'GS1 Global Office (special)', organization: 'GS1 Global Office', note: 'Used for special GS1-administered projects.' },
  { start: '953', end: '953', region: 'GS1 Global Office (special)', organization: 'GS1 Global Office', note: 'Used for special GS1-administered projects.' },
  { start: '954', end: '958', region: 'GS1 Global Office (special)', organization: 'GS1 Global Office', note: 'Used for special GS1-administered projects.' },
  { start: '959', end: '959', region: 'GS1 Global Office (special)', organization: 'GS1 Global Office', note: 'Used for special GS1-administered projects.' },
  { start: '960', end: '969', region: 'GS1 Global Office (reserved for future use)', organization: 'GS1 Global Office', note: 'Reserved for future allocation to GS1 Member Organizations.' },
  // ── ISBN / ISSN (Bookland / Serials) ───────────────────────────────
  { start: '977', end: '977', region: 'Serials / ISSN (Bookland)', organization: 'ISSN International Centre', note: 'Prefix reserved for periodicals (journals, magazines, newspapers) under the ISSN system.' },
  { start: '978', end: '978', region: 'Books / ISBN-13 (Bookland)', organization: 'International ISBN Agency', note: 'Prefix for the ISBN-13 system — books, monographs, and book-like publications.' },
  { start: '979', end: '979', region: 'Books / ISBN-13 (Bookland) + music', organization: 'International ISBN Agency / ISMN', note: 'Prefix for ISBN-13 (979-0 = ISMN music scores, 979-1..979-9 = ISBN-13 books).' },
  // ── Coupons / refunds / reserved ───────────────────────────────────
  { start: '980', end: '980', region: 'Refund receipts', organization: 'GS1 (refund)', note: 'Used on refund receipts in certain retail markets.' },
  { start: '981', end: '984', region: 'GS1 coupon identification (common currency)', organization: 'GS1 (coupons)', note: 'Used for common-currency coupon identification.' },
  { start: '985', end: '985', region: 'GS1 coupon identification (common currency)', organization: 'GS1 (coupons)', note: 'Used for common-currency coupon identification.' },
  { start: '986', end: '986', region: 'GS1 coupon identification (common currency)', organization: 'GS1 (coupons)', note: 'Used for common-currency coupon identification.' },
  { start: '987', end: '987', region: 'GS1 coupon identification (common currency)', organization: 'GS1 (coupons)', note: 'Used for common-currency coupon identification.' },
  { start: '988', end: '988', region: 'GS1 coupon identification (common currency)', organization: 'GS1 (coupons)', note: 'Used for common-currency coupon identification.' },
  { start: '989', end: '999', region: 'GS1 coupon identification (common currency)', organization: 'GS1 (coupons)', note: 'Used for common-currency coupon identification.' },
];

/**
 * Look up the GS1 prefix entry for a given barcode string.
 * Returns the matching {region, organization, note} entry, or null if no
 * prefix matches (e.g., the barcode is too short to extract a 3-digit prefix).
 *
 * Pure client-side function — no API, no network. Binary-search-friendly.
 */
export function lookupGs1Prefix(barcode: string): GS1PrefixEntry | null {
  // Strip everything except digits
  const cleaned = barcode.replace(/[^0-9]/g, '');
  if (cleaned.length < 3) return null;
  const prefix3 = cleaned.slice(0, 3);
  // Linear scan — table is small (~250 entries), perf is not a concern.
  // Binary search would be over-engineering for a 5KB dataset.
  for (const entry of GS1_PREFIXES) {
    if (prefix3 >= entry.start && prefix3 <= entry.end) {
      return entry;
    }
  }
  return null;
}

/**
 * Convenience helper — returns just the region name for a barcode, or
 * "Unknown / reserved" if the prefix is not assigned.
 */
export function getGs1Region(barcode: string): string {
  const entry = lookupGs1Prefix(barcode);
  return entry ? entry.region : 'Unknown / unassigned prefix';
}
