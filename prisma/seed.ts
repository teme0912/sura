import "dotenv/config";
import { PrismaNeon } from "@prisma/adapter-neon";
import { PrismaClient } from "../src/generated/prisma/client";

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error("DATABASE_URL must be configured to seed the database.");
}

const prisma = new PrismaClient({ adapter: new PrismaNeon({ connectionString }) });

const inventory: Record<string, { names: string[]; count: number }> = {
  "Body Care": { count: 7, names: ["Daily Body Lotion","Petroleum Jelly","Antiperspirant Deodorant","Fresh Roll-On","Body Spray","Eau de Parfum","Sensitive Skin Body Cream"] },
  "Soap - Bath": { count: 7, names: ["Classic Bar Soap","Antiseptic Soap","Baby Bath Soap","Moisturising Shower Gel","Deep Clean Body Wash","Liquid Soap Refill","Natural Bath Bar"] },
  "Soap - Hand": { count: 5, names: ["Liquid Hand Wash","Hand Wash Refill","Foaming Hand Wash","Hand Sanitiser Gel","Pocket Hand Sanitiser"] },
  "Soap - Laundry": { count: 6, names: ["Washing Powder","Liquid Laundry Detergent","Laundry Bar Soap","Fabric Softener","Stain Remover","Colour-Safe Detergent"] },
  "Soap - Dish": { count: 5, names: ["Dishwashing Liquid","Dish Soap Bar","Dishwasher Tablets","Scouring Pads","Lemon Dish Wash"] },
  "Cleaning and Household": { count: 10, names: ["Floor Cleaner","Toilet Cleaner","Multi-Surface Cleaner","Laundry Bleach","Disinfectant","Air Freshener","Cleaning Sponge","Garbage Bags","Insect Spray","Mosquito Coils"] },
  "Hair Care": { count: 7, names: ["Daily Shampoo","Repair Conditioner","Hair Oil","Strong Hold Hair Gel","Wide-Tooth Comb","Hair Clips","Hair Brush"] },
  "Oral Care": { count: 5, names: ["Mint Toothpaste","Soft Toothbrush","Alcohol-Free Mouthwash","Dental Floss","Family Toothpaste"] },
  "Wipes and Tissue": { count: 7, names: ["Baby Wipes","Antibacterial Wet Wipes","Makeup Remover Wipes","Facial Tissue","Toilet Paper","Kitchen Paper Towels","Table Napkins"] },
  "Feminine and Baby Care": { count: 10, names: ["Sanitary Pads","Baby Diapers","Baby Lotion","Baby Powder","Baby Oil","Baby Formula","Baby Cereal","Baby Food Jar","Feeding Bottle","Baby Pacifier"] },
  "Shaving": { count: 5, names: ["Triple-Blade Razor","Sensitive Shaving Cream","Aftershave Lotion","Shaving Soap","Disposable Razors"] },
  "Health and First Aid": { count: 7, names: ["Plasters","Cotton Wool","Cotton Buds","Protective Face Masks","Digital Thermometer","Antiseptic Cream","Elastic Bandage"] },
  "Cooking Basics": { count: 18, names: ["Long-Grain Rice","Pasta","All-Purpose Flour","White Sugar","Cooking Salt","Cooking Oil","Mixed Spices","Black Pepper","Baking Powder","Dry Yeast","Vanilla Extract","Cornflour","Tomato Paste","White Vinegar","Soy Sauce","Stock Cubes","Curry Powder","Rolled Oats"] },
  "Canned and Long-life": { count: 8, names: ["Canned Tomatoes","Canned Fish","Canned Beans","Canned Corn","Canned Vegetables","Canned Fruit","Condensed Milk","Evaporated Milk"] },
  "Sauces and Spreads": { count: 8, names: ["Tomato Ketchup","Mayonnaise","Chilli Sauce","Fruit Jam","Pure Honey","Peanut Butter","Chocolate Spread","Long-Life Margarine"] },
  "Breakfast and Drinks": { count: 12, names: ["Breakfast Cereal","Black Tea","Tea Bags","Instant Coffee","Drinking Chocolate","Sugar Sachets","Instant Noodles","Bottled Water","Sparkling Water","Fruit Juice","Soft Drink","Energy Drink"] },
  "Snacks and Sweets": { count: 6, names: ["Sweet Biscuits","Milk Chocolate","Fruit Candy","Salted Chips","Roasted Nuts","Chocolate Cookies"] },
  "Kitchen and Disposables": { count: 7, names: ["Aluminium Foil","Cling Film","Zip Bags","Disposable Plates","Disposable Cups","Drinking Straws","Food Containers"] },
  "Laundry Accessories": { count: 3, names: ["Clothes Pegs","Plastic Clothes Hangers","Laundry Bag"] },
  "Household and Everyday": { count: 12, names: ["Candles","Utility Lighter","Box of Matches","Light Bulbs","Batteries","Shoe Polish","Sewing Kit","Scissors","Packing Tape","Multipurpose Glue","Padlock","Umbrella"] },
  "Stationery and Gifts": { count: 8, names: ["Writing Pens","Notebooks","School Supplies Set","Greeting Cards","Gift Wrap","Small Toy","Party Supplies","Phone Charger"] },
  "Pet": { count: 3, names: ["Dry Dog Food","Dry Cat Food","Pet Treats"] },
  "Services": { count: 3, names: ["Phone Airtime Top-Up","Data Top-Up","Digital Gift Card"] },
};

function slugify(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
}

async function main() {
  let seededProducts = 0;

  for (const [categoryName, category] of Object.entries(inventory)) {
    const savedCategory = await prisma.category.upsert({
      where: { slug: slugify(categoryName) },
      create: { name: categoryName, slug: slugify(categoryName) },
      update: { name: categoryName },
    });

    const products = Array.from({ length: category.count }, (_, index) => {
      const name = category.names[index] ?? `${categoryName} Essential ${index + 1}`;
      seededProducts++;
      return {
        name,
        categoryId: savedCategory.id,
        price: Number((2.49 + ((seededProducts - 1) % 18) * 1.37).toFixed(2)),
        stock: 25 + ((seededProducts - 1) % 75),
        description: `Quality ${name.toLowerCase()} for everyday household needs.`,
      };
    });

    await prisma.product.createMany({ data: products, skipDuplicates: true });
  }

  if (Object.keys(inventory).length !== 23 || seededProducts !== 169) {
    throw new Error(`Expected 23 categories and 169 products; found ${Object.keys(inventory).length} categories and ${seededProducts} products.`);
  }
  console.log(`Ensured ${Object.keys(inventory).length} categories and ${seededProducts} catalog products without deleting existing orders.`);
}

main().finally(() => prisma.$disconnect());
