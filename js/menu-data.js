/**
 * Qarmasha — menu data (categories + items)
 * Single vendor; easy to extend.
 */
// menu-data.js
const MENU = {
  categories: [
    { id: 'all', name: 'الكل' },
    { id: 'sandwiches', name: 'سندويشات' },
    { id: 'meals', name: 'وجبات' },
    { id: 'drinks', name: 'مشروبات' },
    { id: 'sides', name: 'إضافات' },
  ],
  items: [
    { id: 's1', categoryId: 'sandwiches', name: 'شاورما لحم', description: 'لحم طازج، خضار، صلصة', price: 1800, tag: 'الأكثر طلباً' ,image: ' https://emadhassan-123.github.io/Qaramasha/images/pngtree-samosa-halal-food.png' },
    { id: 's2', categoryId: 'sandwiches', name: 'شاورما دجاج', description: 'دجاج مشوي، خضار، ثوم', price: 1600, tag: null ,image: ' https://emadhassan-123.github.io/Qaramasha/images/007_1.webp' },
    { id: 's3', categoryId: 'sandwiches', name: 'فلافل', description: 'فلافل مقلي، طحينة، خضار', price: 1200, tag: null ,image: ' https://emadhassan-123.github.io/Qaramasha/images/pngtree-samosa-halal-food.png' },
    { id: 's4', categoryId: 'sandwiches', name: 'كبة', description: 'كبة مقلية، خضار، لبن', price: 1500, tag: null ,image: 'https://emadhassan-123.github.io/Qaramasha/images/dakh.jpg' },
    { id: 'm1', categoryId: 'meals', name: 'وجبة شاورما لحم', description: 'شاورما لحم، أرز، سلطة، حمص', price: 3500, tag: 'الأكثر طلباً' ,image: ' https://emadhassan-123.github.io/Qaramasha/images/007_1.webp' },
    { id: 'm2', categoryId: 'meals', name: 'وجبة شاورما دجاج', description: 'شاورما دجاج، أرز، سلطة، حمص', price: 3200, tag: null ,image: ' https://emadhassan-123.github.io/Qaramasha/images/pngtree-samosa-halal-food.png' },
    { id: 'm3', categoryId: 'meals', name: 'وجبة كبة', description: 'كبة، أرز، سلطة، لبن', price: 3000, tag: null ,image: ' https://emadhassan-123.github.io/Qaramasha/images/dakh.jpg' },
    { id: 'd1', categoryId: 'drinks', name: 'كولا', description: '٣٣٠ مل', price: 500, tag: null ,image: ' https://emadhassan-123.github.io/Qaramasha/images/pngtree-samosa-halal-food.png' },
    { id: 'd2', categoryId: 'drinks', name: 'عصير برتقال', description: '٣٣٠ مل', price: 600, tag: null ,image: ' https://emadhassan-123.github.io/Qaramasha/images/dakh.jpg' },
    { id: 'd3', categoryId: 'drinks', name: 'ماء', description: '٥٠٠ مل', price: 300, tag: null ,image: ' https://emadhassan-123.github.io/Qaramasha/images/dakh.jpg' },
    { id: 'e1', categoryId: 'sides', name: 'بطاطس', description: 'حجم وسط', price: 800, tag: null ,image: ' https://emadhassan-123.github.io/Qaramasha/images/007_1.webp' },
    { id: 'e2', categoryId: 'sides', name: 'حمص إضافي', description: '١٠٠ غ', price: 400, tag: null ,image: 'https://emadhassan-123.github.io/Qaramasha/images/dakh.jpg' },
  ],
};
