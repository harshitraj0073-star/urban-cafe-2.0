/**
 * Verbatim menu items, categories, prices, badges, and promo data
 * extracted from the Urban Café website.
 */

export const MENU_CATEGORIES = [
  'All',
  'Starters & Sides',
  'Gourmet Mains',
  'Bakery & Desserts',
  'Specialty Coffee',
  'Cold Drinks',
];

export const MENU_ITEMS = [
  {
    id: 'herb-potato-wedges',
    name: 'Herb Potato Wedges',
    price: 149,
    priceLabel: '₹149',
    category: 'Starters & Sides',
    badge: 'Bestseller',
    badgeType: 'popular',
    dietary: 'Veg',
    image: 'images/wedges.jpg',
    alt: 'Herb Potato Wedges',
    description:
      'Crispy fried potato wedges seasoned with garlic, rosemary, and salt, served with herb mayo dip.',
  },
  {
    id: 'chilli-cheese-toast',
    name: 'Chilli Cheese Toast',
    price: 169,
    priceLabel: '₹169',
    category: 'Starters & Sides',
    badge: null,
    badgeType: null,
    dietary: 'Veg',
    image: 'images/toast.jpg',
    alt: 'Chilli Cheese Toast',
    description:
      'Crispy toasted bread topped with melted cheddar cheese, green chillies, and oregano herbs.',
  },
  {
    id: 'pesto-paneer-sandwich',
    name: 'Pesto Paneer Sandwich',
    price: 249,
    priceLabel: '₹249',
    category: 'Gourmet Mains',
    badge: "Chef's Pick",
    badgeType: 'special',
    dietary: 'Veg',
    image: 'images/sandwich.jpg',
    alt: 'Pesto Paneer Grilled Sandwich',
    description:
      'Grilled sandwich layered with spiced paneer, fresh basil pesto sauce, tomatoes, and mozzarella cheese.',
  },
  {
    id: 'creamy-mushroom-alfredo',
    name: 'Creamy Mushroom Alfredo',
    price: 279,
    priceLabel: '₹279',
    category: 'Gourmet Mains',
    badge: null,
    badgeType: null,
    dietary: 'Veg',
    image: 'images/pasta.jpg',
    alt: 'Creamy Mushroom Alfredo Pasta',
    description:
      'Penne pasta cooked in a rich white cheese sauce with sautéed mushrooms, garlic, and herbs.',
  },
  {
    id: 'baked-ny-cheesecake',
    name: 'Baked New York Cheesecake',
    price: 199,
    priceLabel: '₹199',
    category: 'Bakery & Desserts',
    badge: 'Bestseller',
    badgeType: 'popular',
    dietary: 'Veg',
    image: 'images/cheesecake.jpg',
    alt: 'Classic Baked Cheesecake',
    description:
      'Smooth baked cheesecake with a crunchy biscuit base, topped with sweet strawberry fruit sauce.',
  },
  {
    id: 'hot-brownie-ice-cream',
    name: 'Hot Brownie with Ice Cream',
    price: 159,
    priceLabel: '₹159',
    category: 'Bakery & Desserts',
    badge: null,
    badgeType: null,
    dietary: 'Veg',
    image: 'images/brownie.jpg',
    alt: 'Chocolate Fudge Brownie with Ice Cream',
    description:
      'Warm chocolate walnut brownie served with a scoop of vanilla ice cream and warm chocolate sauce.',
  },
  {
    id: 'iced-spanish-latte',
    name: 'Iced Spanish Latte',
    price: 179,
    priceLabel: '₹179',
    category: 'Specialty Coffee',
    badge: 'Signature',
    badgeType: 'special',
    dietary: 'Veg',
    image: 'images/latte.jpg',
    alt: 'Iced Spanish Latte',
    description:
      'Chilled milk mixed with sweet condensed milk, topped with a fresh double espresso shot and ice.',
  },
  {
    id: 'fresh-mint-lemonade',
    name: 'Fresh Mint Lemonade',
    price: 129,
    priceLabel: '₹129',
    category: 'Cold Drinks',
    badge: null,
    badgeType: null,
    dietary: 'Veg',
    image: 'images/lemonade.jpg',
    alt: 'Fresh Mint Lemonade',
    description:
      'Refreshing drink made with fresh lemon juice, crushed green mint leaves, sugar, and sparkling soda.',
  },
];

export const WEEKLY_SPECIAL = {
  tag: 'Weekly Special Offer',
  title: 'Weekend Brunch Feast Combo',
  description:
    'Get any sandwich, one coffee of your choice, and a hot chocolate brownie for a special combo price of only ₹399!',
  promoCode: 'URBANBRUNCH',
  price: 399,
  priceLabel: '₹399',
};
