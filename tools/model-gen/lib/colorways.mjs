// Colorways: factory presets per silhouette. Part codes are stable across models.
// All hex values are sRGB.

export const COLORWAYS = {
  crimson: {
    label: { fa: 'قرمز کلاسیک', en: 'Classic Crimson' },
    presets: [
      {
        name: { fa: 'قرمز کلاسیک', en: 'Classic Crimson' },
        colors: { mesh: '#A3182B', sole: '#F4F1EC', capToe: '#E8E1D6', band: '#A3182B', laces: '#F7F5F2', eyelets: '#C8C2B8', patch: '#E0D7C9', lining: '#5C1A22' },
      },
      {
        name: { fa: 'شب‌قرمز', en: 'Midnight Ember' },
        colors: { mesh: '#7E1220', sole: '#1C1C1E', capToe: '#2A2A2E', band: '#7E1220', laces: '#1C1C1E', eyelets: '#6E6E73', patch: '#A3182B', lining: '#3A0E14' },
      },
      {
        name: { fa: 'شیر و قرمز', en: 'Cream & Crimson' },
        colors: { mesh: '#EFE9DE', sole: '#C9B8A4', capToe: '#A3182B', band: '#A3182B', laces: '#EFE9DE', eyelets: '#B4A894', patch: '#A3182B', lining: '#D8CDBE' },
      },
    ],
  },

  glacier: {
    label: { fa: 'یخی', en: 'Glacier' },
    presets: [
      {
        name: { fa: 'یخ روشن', en: 'Pale Ice' },
        colors: { mesh: '#DCE7EE', sole: '#FFFFFF', capToe: '#C7D6E0', band: '#9FB6C6', laces: '#FFFFFF', eyelets: '#AEBFCC', patch: '#8FA9BC', lining: '#B9C9D6' },
      },
      {
        name: { fa: 'سرمه‌ای اقیانوس', en: 'Deep Ocean' },
        colors: { mesh: '#173A5E', sole: '#0E2438', capToe: '#215074', band: '#173A5E', laces: '#DCE7EE', eyelets: '#8FA9BC', patch: '#DCE7EE', lining: '#0E2438' },
      },
      {
        name: { fa: 'فیروزه‌ای', en: 'Turquoise Mist' },
        colors: { mesh: '#7FC8C4', sole: '#F2F7F7', capToe: '#A9DAD7', band: '#4E9E9A', laces: '#FFFFFF', eyelets: '#BFD9D7', patch: '#2E6E6B', lining: '#B7DCD9' },
      },
    ],
  },

  olive: {
    label: { fa: 'زیتونی', en: 'Olive' },
    presets: [
      {
        name: { fa: 'زیتونی نظامی', en: 'Field Olive' },
        colors: { mesh: '#5A6136', sole: '#2E2F28', capToe: '#6E7647', band: '#454A2B', laces: '#C8C3A8', eyelets: '#8A8A78', patch: '#2E2F28', lining: '#3B3F26' },
      },
      {
        name: { fa: 'خاک و کتان', en: 'Earth & Canvas' },
        colors: { mesh: '#8C7A5B', sole: '#E4DCCB', capToe: '#A08D6C', band: '#6D5F47', laces: '#EDE6D8', eyelets: '#B6A98F', patch: '#5A4C3A', lining: '#7A6A50' },
      },
      {
        name: { fa: 'سبز جنگل', en: 'Forest' },
        colors: { mesh: '#28482F', sole: '#D8D2C2', capToe: '#335C3B', band: '#1D3623', laces: '#EDE6D8', eyelets: '#8DA592', patch: '#C7A54A', lining: '#1D3623' },
      },
    ],
  },

  bone: {
    label: { fa: 'استخوانی', en: 'Bone' },
    presets: [
      {
        name: { fa: 'استخوانی کلاسیک', en: 'Bone Classic' },
        colors: { mesh: '#EFEAE0', sole: '#F7F4EE', capToe: '#DCD4C4', band: '#EFEAE0', laces: '#FFFFFF', eyelets: '#CFC6B5', patch: '#C9BFAE', lining: '#D8D0C1' },
      },
      {
        name: { fa: 'قهوه‌ای چرمی', en: 'Tan Leather' },
        colors: { mesh: '#C8A06A', sole: '#F1E6D3', capToe: '#A97F49', band: '#8E6534', laces: '#F3EADC', eyelets: '#DDBE91', patch: '#6B4A25', lining: '#9C7443' },
      },
      {
        name: { fa: 'مشکی مینیمال', en: 'Minimal Black' },
        colors: { mesh: '#1E1E20', sole: '#F2F2F2', capToe: '#2A2A2D', band: '#1E1E20', laces: '#1E1E20', eyelets: '#6E6E73', patch: '#F2F2F2', lining: '#141416' },
      },
    ],
  },

  midnight: {
    label: { fa: 'نیمه‌شب', en: 'Midnight' },
    presets: [
      {
        name: { fa: 'نیمه‌شب', en: 'Midnight' },
        colors: { mesh: '#14161F', sole: '#F5F5F7', capToe: '#22252F', band: '#14161F', laces: '#2A2E3A', eyelets: '#7C8194', patch: '#F5F5F7', lining: '#0B0C11' },
      },
      {
        name: { fa: 'شب‌آبی', en: 'Night Blue' },
        colors: { mesh: '#1B2B4A', sole: '#E8EDF5', capToe: '#2A3E63', band: '#1B2B4A', laces: '#C8D4E6', eyelets: '#8298B8', patch: '#C8D4E6', lining: '#101A2D' },
      },
      {
        name: { fa: 'طلایی شب', en: 'Night Gold' },
        colors: { mesh: '#14161F', sole: '#14161F', capToe: '#B8975A', band: '#B8975A', laces: '#14161F', eyelets: '#D8BC84', patch: '#D8BC84', lining: '#0B0C11' },
      },
    ],
  },

  sand: {
    label: { fa: 'شنی', en: 'Sand' },
    presets: [
      {
        name: { fa: 'شنی', en: 'Desert Sand' },
        colors: { mesh: '#D9C7A7', sole: '#FAF6EE', capToe: '#C4AF8C', band: '#B9A382', laces: '#FAF6EE', eyelets: '#C9B79A', patch: '#8E7A5B', lining: '#C7B395' },
      },
      {
        name: { fa: 'آجری', en: 'Terracotta' },
        colors: { mesh: '#B4644A', sole: '#F3E7DA', capToe: '#8F4A35', band: '#B4644A', laces: '#F3E7DA', eyelets: '#D1A38F', patch: '#6E3727', lining: '#8F4A35' },
      },
      {
        name: { fa: 'سفید صدفی', en: 'Pearl White' },
        colors: { mesh: '#F7F4EF', sole: '#EDE7DE', capToe: '#E4DCD0', band: '#D9CFC1', laces: '#FFFFFF', eyelets: '#CFC5B7', patch: '#B7AC9C', lining: '#E7E0D6' },
      },
    ],
  },

  onyx: {
    label: { fa: 'اونیکس', en: 'Onyx' },
    presets: [
      {
        name: { fa: 'اونیکس', en: 'Onyx' },
        colors: { mesh: '#17171A', sole: '#2A2A2E', capToe: '#1F1F23', band: '#17171A', laces: '#2A2A2E', eyelets: '#6E6E73', patch: '#8A8A90', lining: '#0E0E11' },
      },
      {
        name: { fa: 'سیاه و طلایی', en: 'Black & Gold' },
        colors: { mesh: '#17171A', sole: '#F4F1EA', capToe: '#C2A057', band: '#C2A057', laces: '#17171A', eyelets: '#DCC081', patch: '#C2A057', lining: '#0E0E11' },
      },
      {
        name: { fa: 'رد خاکستر', en: 'Ash Red' },
        colors: { mesh: '#3A3536', sole: '#E9E4DC', capToe: '#8E2B2B', band: '#8E2B2B', laces: '#3A3536', eyelets: '#9A9A96', patch: '#8E2B2B', lining: '#1F1C1D' },
      },
    ],
  },

  cobalt: {
    label: { fa: 'کبالت', en: 'Cobalt' },
    presets: [
      {
        name: { fa: 'کبالت', en: 'Cobalt' },
        colors: { mesh: '#1F48B8', sole: '#F2F4F8', capToe: '#2F5FD0', band: '#14337F', laces: '#F2F4F8', eyelets: '#9DB4E8', patch: '#F2F4F8', lining: '#122A66' },
      },
      {
        name: { fa: 'آبی و زرد', en: 'Blue & Yellow' },
        colors: { mesh: '#1F48B8', sole: '#F2F4F8', capToe: '#F2C230', band: '#14337F', laces: '#F2C230', eyelets: '#9DB4E8', patch: '#F2C230', lining: '#122A66' },
      },
      {
        name: { fa: 'آبی یخی', en: 'Icy Blue' },
        colors: { mesh: '#8FB4E8', sole: '#FFFFFF', capToe: '#B7CFEF', band: '#5B87CF', laces: '#FFFFFF', eyelets: '#C9D8F0', patch: '#2F5FD0', lining: '#7FA3D8' },
      },
    ],
  },

  wheat: {
    label: { fa: 'گندمی', en: 'Wheat' },
    presets: [
      {
        name: { fa: 'گندمی', en: 'Wheat' },
        colors: { mesh: '#C8A469', sole: '#D9BE8A', capToe: '#B38E52', band: '#A88042', laces: '#E8D2A8', eyelets: '#D6BC8C', patch: '#6E5330', lining: '#B3925C' },
      },
      {
        name: { fa: 'قندیل کاجی', en: 'Pine Brown' },
        colors: { mesh: '#6B4E2E', sole: '#E4D6BC', capToe: '#8A6A42', band: '#4B3520', laces: '#E8D2A8', eyelets: '#B29466', patch: '#2F4A34', lining: '#4B3520' },
      },
      {
        name: { fa: 'کرمی', en: 'Cream' },
        colors: { mesh: '#EDE3D2', sole: '#F7F1E6', capToe: '#DCCDB4', band: '#C8B48F', laces: '#FFFFFF', eyelets: '#D6C9B2', patch: '#A28E6C', lining: '#DCD0BD' },
      },
    ],
  },

  bubblegum: {
    label: { fa: 'آدامسی', en: 'Bubblegum' },
    presets: [
      {
        name: { fa: 'آدامسی', en: 'Bubblegum' },
        colors: { mesh: '#E88BB0', sole: '#FFFFFF', capToe: '#F2AEC8', band: '#C96A92', laces: '#FFFFFF', eyelets: '#F0C4D6', patch: '#C96A92', lining: '#D887A7' },
      },
      {
        name: { fa: 'توت‌فرنگی و شکلات', en: 'Berry Choco' },
        colors: { mesh: '#B23A5B', sole: '#F5E8DC', capToe: '#D1557A', band: '#7A2439', laces: '#F5E8DC', eyelets: '#D89AB0', patch: '#7A2439', lining: '#8E2D45' },
      },
      {
        name: { fa: 'بنفش اسطوخودوس', en: 'Lavender' },
        colors: { mesh: '#B79BD8', sole: '#FAF7FF', capToe: '#CBB4E6', band: '#8E6CB8', laces: '#FFFFFF', eyelets: '#D6C7EA', patch: '#6E4E96', lining: '#A88CC8' },
      },
    ],
  },

  aqua: {
    label: { fa: 'آبی‌آبی', en: 'Aqua' },
    presets: [
      {
        name: { fa: 'آبی‌آبی', en: 'Aqua' },
        colors: { mesh: '#5BC8D8', sole: '#FFFFFF', capToe: '#8FDCE6', band: '#2E9FAF', laces: '#FFFFFF', eyelets: '#B5E2E9', patch: '#2E9FAF', lining: '#4FB0BF' },
      },
      {
        name: { fa: 'فیروزه و نارنجی', en: 'Aqua & Tangerine' },
        colors: { mesh: '#5BC8D8', sole: '#F7F5F0', capToe: '#F08C3A', band: '#2E9FAF', laces: '#F08C3A', eyelets: '#F5C89A', patch: '#2E9FAF', lining: '#4FB0BF' },
      },
      {
        name: { fa: 'سبز نعنایی', en: 'Mint' },
        colors: { mesh: '#A8DCB8', sole: '#FFFFFF', capToe: '#C7E9D2', band: '#7AC090', laces: '#FFFFFF', eyelets: '#D0EBD8', patch: '#4E9468', lining: '#96CFA8' },
      },
    ],
  },

  sunbeam: {
    label: { fa: 'آفتابی', en: 'Sunbeam' },
    presets: [
      {
        name: { fa: 'آفتابی', en: 'Sunbeam' },
        colors: { mesh: '#F2C230', sole: '#FFFFFF', capToe: '#F7D66A', band: '#D1A015', laces: '#FFFFFF', eyelets: '#F5DE96', patch: '#D1A015', lining: '#E0B02A' },
      },
      {
        name: { fa: 'زرد و آبی', en: 'Sun & Sky' },
        colors: { mesh: '#F2C230', sole: '#F2F4F8', capToe: '#2F5FD0', band: '#D1A015', laces: '#2F5FD0', eyelets: '#F5DE96', patch: '#2F5FD0', lining: '#E0B02A' },
      },
      {
        name: { fa: 'نارنجی مرجانی', en: 'Coral' },
        colors: { mesh: '#F0895A', sole: '#FFFFFF', capToe: '#F5AE8A', band: '#C66137', laces: '#FFFFFF', eyelets: '#F5C9AE', patch: '#C66137', lining: '#E07A4C' },
      },
    ],
  },
};

/** Palette shared by the customizer (colors offered per part). */
export const PALETTE = [
  // neutrals
  '#FFFFFF', '#F4F1EC', '#DCD6CB', '#B8B2A7', '#8A857C', '#5A564F', '#2E2C29', '#141312',
  // warm
  '#A3182B', '#D9553F', '#E8894A', '#F2C230', '#C8A469', '#8E6534', '#B4644A', '#7A2439',
  // cool
  '#1F48B8', '#2F5FD0', '#5BC8D8', '#7FC8C4', '#28482F', '#5A6136', '#B79BD8', '#E88BB0',
];
