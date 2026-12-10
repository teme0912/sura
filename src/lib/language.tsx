"use client";

import { createContext, useContext, useEffect, useSyncExternalStore, type ReactNode } from "react";

export type Language = "en" | "am";
type Values = Record<string, string | number>;
type LanguageContextValue = { language: Language; toggleLanguage: () => void; t: (text: string, values?: Values) => string };

const LANGUAGE_STORAGE_KEY = "biruk-mart-language";
const languageListeners = new Set<() => void>();

const amharic: Record<string, string> = {
  "Shop Smart. Live Better.": "በብልሃት ይግዙ፣ በተሻለ ይኑሩ።",
  "Free Delivery on Orders Over {amount}": "ከ{amount} በላይ ለሆኑ ትዕዛዞች ነፃ የማድረስ አገልግሎት",
  "Secure Payment": "ደህንነቱ የተጠበቀ ክፍያ",
  "24/7 Customer Support": "24/7 የደንበኛ ድጋፍ",
  "Home": "መነሻ",
  "About": "ስለ እኛ",
  "Products": "ምርቶች",
  "Offers": "ቅናሾች",
  "Contact": "ያግኙን",
  "Menu": "ምናሌ",
  "Search products...": "ምርቶችን ይፈልጉ...",
  "Matching products": "የተዛመዱ ምርቶች",
  "Popular picks": "ተወዳጅ ምርቶች",
  "No matching products.": "የተዛመደ ምርት አልተገኘም።",
  "All Categories": "ሁሉም ምድቦች",
  "CURATED GLOBAL": "ከዓለም የተመረጡ",
  "SELECTION": "ምርቶች",
  "TEMPERATURE CONTROLLED": "በተገቢው ሙቀት የሚጠበቅ",
  "DELIVERY": "ማድረስ",
  "TRUSTED": "የታመኑ",
  "PARTNERSHIPS": "አጋርነቶች",
  "Fresh Picks for Every": "ለዕለት ተዕለት ፍላጎት",
  "Part of Your Day.": "ትኩስ ምርጫዎች።",
  "Everyday essentials, carefully selected": "የዕለት ተዕለት አስፈላጊ ምርቶች፣ በጥንቃቄ የተመረጡ",
  "and delivered right to your door.": "እስከ ቤትዎ ድረስ ይደርሳሉ።",
  "Your Home, Stocked": "ቤትዎን በጥራት ምርቶች",
  "With the Good Stuff.": "ያሟሉ።",
  "Discover pantry favorites and household": "የሚወዷቸውን የምግብ እና የቤት ውስጥ",
  "essentials from trusted partners.": "አስፈላጊ ምርቶችን ከታመኑ አጋሮች ያግኙ።",
  "A World of Everyday": "የዕለት ተዕለት አስፈላጊ ምርቶች",
  "Essentials Awaits.": "ዓለም ይጠብቅዎታል።",
  "Shop smarter with a curated selection": "በተመረጡ ምርቶች በብልሃት ይግዙ",
  "for your home and family.": "ለቤትዎ እና ለቤተሰብዎ።",
  "Biruk Mart: Global Groceries,": "ቢሩክ ማርት፦ ዓለም አቀፍ ግሮሰሪዎች፣",
  "Local Freshness.": "የአካባቢ ትኩስነት።",
  "Your World Delivered: From Local Farms to": "ዓለምዎ እስከ ቤትዎ፦ ከአካባቢ እርሻዎች እስከ",
  "Your Table, Experience a Universe of Taste.": "ገበታዎ፣ የተለያዩ ጣዕሞችን ይቅመሱ።",
  "Order updates": "የትዕዛዝ ዝማኔዎች",
  "One easy place to shop": "በአንድ ቀላል ቦታ ይግዙ",
  "Everyday essentials for your whole home.": "ለቤትዎ ሁሉ የዕለት ተዕለት አስፈላጊ ምርቶች።",
  "From pantry staples and fresh favorites to personal care, baby needs and pet supplies, find the things your household reaches for—all together at Biruk Mart.": "ከምግብ እና ትኩስ ምርቶች እስከ የግል እንክብካቤ፣ የሕፃናት እና የቤት እንስሳት አስፈላጊ እቃዎች፣ ለቤተሰብዎ የሚያስፈልጉትን ሁሉ በቢሩክ ማርት ያግኙ።",
  "23 easy-to-browse categories": "በቀላሉ የሚታዩ 23 ምድቦች",
  "Useful picks for everyday life": "ለዕለት ተዕለት ኑሮ የሚጠቅሙ ምርቶች",
  "Explore our categories": "ምድቦቻችንን ይመልከቱ",
  "Groceries, home care & more": "ግሮሰሪ፣ የቤት እንክብካቤ እና ሌሎችም",
  "Find what you need": "የሚፈልጉትን ያግኙ",
  "Clear categories make it easy to find the right everyday products.": "ግልጽ ምድቦች ትክክለኛውን የዕለት ተዕለት ምርት ለማግኘት ያግዛሉ።",
  "View all {count} categories": "ሁሉንም {count} ምድቦች ይመልከቱ",
  "products": "ምርቶች",
  "Selected category": "የተመረጠ ምድብ",
  "From our catalog": "ከምርቶቻችን",
  "Popular everyday picks": "ተወዳጅ የዕለት ተዕለት ምርቶች",
  "Show all products": "ሁሉንም ምርቶች አሳይ",
  "See our current offer": "የአሁኑን ቅናሽ ይመልከቱ",
  "Out of stock": "ከክምችት ውጭ",
  "A handy pick for everyday life.": "ለዕለት ተዕለት ኑሮ ጠቃሚ ምርት።",
  "Add": "ጨምር",
  "{count} available": "{count} በክምችት አለ",
  "Currently unavailable": "በአሁኑ ጊዜ የለም",
  "There are no products in this category yet.": "በዚህ ምድብ ውስጥ ገና ምርቶች የሉም።",
  "Your basket": "ቅርጫትዎ",
  "Shopping cart": "የግዢ ቅርጫት",
  "Thank you for your order!": "ስለ ትዕዛዝዎ እናመሰግናለን!",
  "Order #{number} is ready for payment. Save this 8-character number and enter it in Track your order on the home page to see approval and delivery updates. Use your private order page below for payment and receipt actions.": "ትዕዛዝ #{number} ለክፍያ ዝግጁ ነው። ይህን 8 ቁምፊ ቁጥር ያስቀምጡና በመነሻ ገጹ ላይ ያስገቡት። ለክፍያ እና ደረሰኝ የግል የትዕዛዝ ገጽዎን ይጠቀሙ።",
  "View order and payment steps": "ትዕዛዝን እና የክፍያ ደረጃዎችን ይመልከቱ",
  "You unlocked free delivery!": "ነፃ ማድረስ አግኝተዋል!",
  "Add {amount} more to get free delivery.": "ነፃ ማድረስ ለማግኘት {amount} ተጨማሪ ይጨምሩ።",
  "Free delivery on orders of {amount} or more": "ከ{amount} ጀምሮ ለሆኑ ትዕዛዞች ነፃ ማድረስ",
  "Your cart is waiting": "ቅርጫትዎ እየጠበቀ ነው",
  "Add a few everyday essentials and they’ll show up here.": "ጥቂት አስፈላጊ ምርቶችን ይጨምሩ፤ እዚህ ይታያሉ።",
  "Subtotal": "ንዑስ ድምር",
  "Delivery offer is applied when your subtotal reaches {amount}.": "ንዑስ ድምርዎ {amount} ሲደርስ የማድረስ ቅናሹ ይተገበራል።",
  "Continue to checkout": "ወደ ክፍያ ይቀጥሉ",
  "Delivery details": "የማድረሻ ዝርዝሮች",
  "Full name": "ሙሉ ስም",
  "Phone number": "ስልክ ቁጥር",
  "Optional": "አማራጭ",
  "Delivery address": "የማድረሻ አድራሻ",
  "Submitting order...": "ትዕዛዙ በመላክ ላይ...",
  "Place order": "ትዕዛዝ ያስገቡ",
  "After placing your order, choose bank transfer or Telebirr on your private order page and upload your receipt screenshot. The store approves orders after verifying payment.": "ትዕዛዝዎን ካስገቡ በኋላ በግል የትዕዛዝ ገጽዎ ላይ የባንክ ዝውውር ወይም ቴሌብር ይምረጡና ደረሰኝ ይላኩ። ክፍያው ከተረጋገጠ በኋላ ሱቁ ትዕዛዙን ያጸድቃል።",
  "Added to your cart.": "ወደ ቅርጫትዎ ተጨምሯል።",
  "Only {count} {name} available.": "{name} በክምችት {count} ብቻ አለ።",
  "{name} is currently out of stock.": "{name} በአሁኑ ጊዜ ከክምችት ውጭ ነው።",
  "Your cart could not be saved in this browser. Check your browser storage settings.": "ቅርጫትዎ በዚህ አሳሽ ውስጥ ሊቀመጥ አልቻለም። የአሳሹን ማከማቻ ቅንብሮች ይመልከቱ።",
  "We could not submit your order right now. Your cart is saved; please try again.": "ትዕዛዝዎን አሁን መላክ አልቻልንም። ቅርጫትዎ ተቀምጧል፤ እንደገና ይሞክሩ።",
  "Track your order": "ትዕዛዝዎን ይከታተሉ",
  "Enter the last 8 characters of your order number to see its current status and store updates.": "የትዕዛዝ ቁጥርዎን የመጨረሻ 8 ቁምፊዎች በማስገባት ሁኔታውን እና ዝማኔዎችን ይመልከቱ።",
  "Order number": "የትዕዛዝ ቁጥር",
  "Check status": "ሁኔታውን ይመልከቱ",
  "Checking...": "በመፈተሽ ላይ...",
  "We couldn't check your order right now. Please try again.": "ትዕዛዝዎን አሁን ማረጋገጥ አልቻልንም። እንደገና ይሞክሩ።",
  "We couldn't refresh the status just now. Please try again shortly.": "ሁኔታውን አሁን ማዘመን አልቻልንም። በቅርቡ እንደገና ይሞክሩ።",
  "Payment details and receipt actions are available from the private order link provided after checkout.": "የክፍያ ዝርዝሮች እና ደረሰኝ ለመላክ ከክፍያ በኋላ የተሰጠውን የግል የትዕዛዝ ሊንክ ይጠቀሙ።",
  "Order received": "ትዕዛዙ ደርሷል",
  "Message from the store": "ከሱቁ የተላከ መልዕክት",
  "Payment verified by the store": "ክፍያው በሱቁ ተረጋግጧል",
  "Order approved and sent for preparation": "ትዕዛዙ ጸድቆ ለዝግጅት ተልኳል",
  "Order marked as shipped": "ትዕዛዙ ተልኳል",
  "Order marked as delivered": "ትዕዛዙ ደርሷል",
  "Order cancelled": "ትዕዛዙ ተሰርዟል",
  "Delivered": "ደርሷል",
  "On the way": "በመንገድ ላይ",
  "Approved — preparing your order": "ጸድቋል — ትዕዛዝዎ በመዘጋጀት ላይ",
  "Payment receipt under review": "የክፍያ ደረሰኙ በመገምገም ላይ ነው",
  "Payment receipt needs attention": "የክፍያ ደረሰኙ ማስተካከያ ይፈልጋል",
  "Payment verified — awaiting approval": "ክፍያው ተረጋግጧል — ማጽደቅን በመጠባበቅ ላይ",
  "Pending — payment not received": "በመጠባበቅ ላይ — ክፍያ አልደረሰም",
  "This order was cancelled. Contact the store if you already sent a payment.": "ይህ ትዕዛዝ ተሰርዟል። ክፍያ ከላኩ ሱቁን ያግኙ።",
  "Your order has been delivered. Thank you for shopping with Biruk Mart.": "ትዕዛዝዎ ደርሷል። ከቢሩክ ማርት ስለገዙ እናመሰግናለን።",
  "Your order is on its way. Check back here for further updates.": "ትዕዛዝዎ በመንገድ ላይ ነው። ለተጨማሪ ዝማኔዎች እዚህ ይመለሱ።",
  "The store approved your order and is preparing it for delivery.": "ሱቁ ትዕዛዝዎን አጽድቆ ለማድረስ በማዘጋጀት ላይ ነው።",
  "The store approved your order. Follow the private order page to complete payment.": "ሱቁ ትዕዛዝዎን አጽድቋል። ክፍያውን ለመጨረስ የግል የትዕዛዝ ገጹን ይጠቀሙ።",
  "The store is reviewing your payment receipt. This status updates after review.": "ሱቁ የክፍያ ደረሰኝዎን በመገምገም ላይ ነው። ከግምገማው በኋላ ሁኔታው ይዘምናል።",
  "Please open your private order page to check the payment instructions and submit a new receipt.": "የክፍያ መመሪያዎችን ለማየት እና አዲስ ደረሰኝ ለመላክ የግል የትዕዛዝ ገጽዎን ይክፈቱ።",
  "Your payment is confirmed. The store will approve your order before preparing it.": "ክፍያዎ ተረጋግጧል። ሱቁ ትዕዛዝዎን ከማዘጋጀቱ በፊት ያጸድቃል።",
  "Your order is waiting for payment. Open your private order page for payment instructions.": "ትዕዛዝዎ ክፍያን በመጠባበቅ ላይ ነው። የክፍያ መመሪያዎችን ለማየት የግል ገጹን ይክፈቱ።",
  "Last updated {date}": "መጨረሻ የተዘመነው {date}",
  "PRIVATE ORDER PAGE": "የግል የትዕዛዝ ገጽ",
  "Order center": "የትዕዛዝ ማዕከል",
  "Continue shopping": "ግዢዎን ይቀጥሉ",
  "Keep this private link to follow your order and complete payment securely.": "ትዕዛዝዎን ለመከታተል እና ክፍያውን በደህና ለመፈጸም ይህን የግል ሊንክ ይያዙ።",
  "Waiting for payment": "ክፍያን በመጠባበቅ ላይ",
  "Approved — payment needed": "ጸድቋል — ክፍያ ያስፈልጋል",
  "Payment verified — preparing order": "ክፍያው ተረጋግጧል — ትዕዛዙ በመዘጋጀት ላይ",
  "Choose how to pay": "እንዴት መክፈል እንደሚፈልጉ ይምረጡ",
  "Payment confirmed": "ክፍያው ተረጋግጧል",
  "Receipt submitted": "ደረሰኙ ተልኳል",
  "SECURE PAYMENT": "ደህንነቱ የተጠበቀ ክፍያ",
  "Order total": "ጠቅላላ የትዕዛዝ ዋጋ",
  "Messages from the store": "ከሱቁ የተላኩ መልዕክቶች",
  "Quantity: {count}": "ብዛት፦ {count}",
  "Placed {date}": "የተሰጠበት ቀን {date}",
  "This page checks for order updates automatically every 30 seconds.": "ይህ ገጽ በየ30 ሰከንዱ የትዕዛዝ ዝማኔዎችን በራስ-ሰር ይፈትሻል።",
  "This private order link is the only way to view its details. Don’t share it publicly.": "የትዕዛዙን ዝርዝሮች ለማየት ይህ የግል ሊንክ ብቻ ነው። በይፋ አያጋሩት።",
  "Bank transfer": "የባንክ ዝውውር",
  "Telebirr": "ቴሌብር",
  "MOBILE MONEY": "በሞባይል ገንዘብ",
  "BANK TRANSFER": "የባንክ ዝውውር",
  "Transfer the exact total to the bank account, then send a screenshot of the receipt.": "ትክክለኛውን ጠቅላላ ገንዘብ ወደ ባንክ ሂሳቡ ያስተላልፉ፣ ከዚያ የደረሰኙን ምስል ይላኩ።",
  "Send the exact total to the Telebirr number, then upload your payment screenshot.": "ትክክለኛውን ጠቅላላ ገንዘብ ወደ ቴሌብር ቁጥሩ ይላኩ፣ ከዚያ የክፍያ ምስልዎን ይላኩ።",
  "Select the payment method you want to use:": "መጠቀም የሚፈልጉትን የክፍያ ዘዴ ይምረጡ፦",
  "Payment method": "የክፍያ ዘዴ",
  "Pay from your mobile wallet": "ከሞባይል ቦርሳዎ ይክፈሉ",
  "Pay from your bank account": "ከባንክ ሂሳብዎ ይክፈሉ",
  "Apply payment method": "የክፍያ ዘዴውን ተግብር",
  "YOUR SELECTED METHOD": "የመረጡት ዘዴ",
  "Change": "ቀይር",
  "Bank": "ባንክ",
  "Account holder": "የሂሳቡ ባለቤት",
  "Telebirr number": "የቴሌብር ቁጥር",
  "Account number": "የሂሳብ ቁጥር",
  "Amount to send": "የሚላክ መጠን",
  "Choose a receipt screenshot or PDF": "የደረሰኝ ምስል ወይም PDF ይምረጡ",
  "JPG, PNG, WebP or PDF · maximum 3 MB": "JPG፣ PNG፣ WebP ወይም PDF · ከ3 ሜባ ያልበለጠ",
  "Uploading securely...": "በደህና በመላክ ላይ...",
  "Send Telebirr receipt": "የቴሌብር ደረሰኝ ላክ",
  "Send bank transfer receipt": "የባንክ ዝውውር ደረሰኝ ላክ",
  "Telebirr details are not set up yet. Please contact the store before paying.": "የቴሌብር ዝርዝሮች ገና አልተዘጋጁም። ከመክፈልዎ በፊት ሱቁን ያግኙ።",
  "Bank transfer details are not set up yet. Please contact the store before paying.": "የባንክ ዝርዝሮች ገና አልተዘጋጁም። ከመክፈልዎ በፊት ሱቁን ያግኙ።",
  "Online card checkout is no longer available for this order. Contact the store before sending payment so the payment method can be confirmed safely.": "ለዚህ ትዕዛዝ የኦንላይን ካርድ ክፍያ አይገኝም። ከመክፈልዎ በፊት የክፍያ ዘዴውን ለማረጋገጥ ሱቁን ያግኙ።",
  "The previous receipt could not be verified. Check the amount and upload a new screenshot.": "የቀድሞው ደረሰኝ ሊረጋገጥ አልቻለም። መጠኑን ያረጋግጡና አዲስ ምስል ይላኩ።",
  "Receipt {name} received. The store will verify the transfer before approving your order.": "ደረሰኝ {name} ደርሷል። ሱቁ ትዕዛዝዎን ከማጽደቁ በፊት ዝውውሩን ያረጋግጣል።",
  "Your payment has been verified. The store will approve your order before preparing it.": "ክፍያዎ ተረጋግጧል። ሱቁ ትዕዛዝዎን ከማዘጋጀቱ በፊት ያጸድቃል።",
  "Your payment has been verified. We’ll update this page as your order is prepared and delivered.": "ክፍያዎ ተረጋግጧል። ትዕዛዝዎ ሲዘጋጅ እና ሲደርስ ይህን ገጽ እናዘምናለን።",
  "Receipt under review": "ደረሰኙ በመገምገም ላይ",
  "Your payment receipt is with the store for review. We’ll update this page when it has been checked.": "የክፍያ ደረሰኝዎ በሱቁ እየተገመገመ ነው። ከተመረመረ በኋላ ይህን ገጽ እናዘምናለን።",
  "A little more about us": "ስለ እኛ ትንሽ ተጨማሪ",
  "Everyday shopping, made simpler.": "የዕለት ተዕለት ግዢን ቀላል ማድረግ።",
  "Explore the store": "ሱቁን ይመልከቱ",
  "Good things for everyday life": "ለዕለት ተዕለት ኑሮ ጥሩ ነገሮች",
  "One store. Lots of everyday essentials.": "አንድ ሱቅ። ብዙ የዕለት ተዕለት አስፈላጊ ምርቶች።",
  "Explore the range": "ምርቶቹን ይመልከቱ",
  "What can you find here?": "እዚህ ምን ማግኘት ይችላሉ?",
  "easy-to-browse categories": "ለማሰስ ቀላል ምድቦች",
  "products in our catalog": "ምርቶች በካታሎጋችን ውስጥ",
  "simple place to start": "ለመጀመር ቀላል ቦታ",
  "{count} categories": "{count} ምድቦች",
  "item": "እቃ",
  "items": "እቃዎች",
  "to explore": "ለመመልከት",
  "Our categories are being prepared. Please check back soon.": "ምድቦቻችን በመዘጋጀት ላይ ናቸው። በቅርቡ ይመለሱ።",
  "From the live catalog": "ከአሁኑ ካታሎግ",
  "A few things in our store": "በሱቃችን ውስጥ ያሉ ጥቂት ምርቶች",
  "Visit Biruk Mart": "ቢሩክ ማርትን ይጎብኙ",
  "A useful everyday pick for your home.": "ለቤትዎ ጠቃሚ የዕለት ተዕለት ምርት።",
  "There are no products in the catalog yet. Add products to Neon to show them here.": "በካታሎጉ ውስጥ ገና ምርቶች የሉም። እዚህ ለማሳየት ምርቶችን ያክሉ።",
  "Back to home": "ወደ መነሻ ተመለስ",
  "Biruk Mart · Shop Smart. Live Better.": "ቢሩክ ማርት · በብልሃት ይግዙ፣ በተሻለ ይኑሩ።",
  "More ease. Less delivery cost.": "የበለጠ ቀላል። ያነሰ የማድረሻ ወጪ።",
  "Stock up on the things you need. We’ll take care of delivery when your order reaches {amount}.": "የሚያስፈልጉዎትን ምርቶች ይምረጡ። ትዕዛዝዎ {amount} ሲደርስ የማድረስ ወጪውን እንሸፍናለን።",
  "AVAILABLE NOW": "አሁን ይገኛል",
  "Free delivery": "ነፃ ማድረስ",
  "When your cart subtotal is {amount} or more": "የቅርጫትዎ ንዑስ ድምር {amount} ወይም ከዚያ በላይ ሲሆን",
  "Add products to your cart": "ምርቶችን ወደ ቅርጫትዎ ይጨምሩ",
  "Reach {amount}": "{amount} ይድረሱ",
  "Free delivery is applied": "ነፃ ማድረስ ተተግብሯል",
  "Start shopping": "ግዢ ይጀምሩ",
  "Simple and straightforward": "ቀላል እና ግልጽ",
  "Your everyday basket, delivered.": "የዕለት ተዕለት ቅርጫትዎ እስከ ቤትዎ።",
  "Add the groceries and household products you need. The cart tracks your subtotal and shows how much is left before the free-delivery offer is unlocked. No code needed.": "የሚያስፈልጉዎትን ግሮሰሪ እና የቤት እቃዎች ይጨምሩ። ቅርጫቱ ንዑስ ድምርዎን ይከታተላል እና ነፃ ማድረስ ለማግኘት ምን ያህል እንደቀረ ያሳያል። ኮድ አያስፈልግም።",
  "Browse products": "ምርቶችን ይመልከቱ",
  "From our {count}-product catalog": "ከ{count} ምርቶች ካታሎጋችን",
  "Everyday picks to get you started": "ለመጀመር የዕለት ተዕለት ምርጫዎች",
  "Shop all products": "ሁሉንም ምርቶች ይግዙ",
  "New products and offers are on the way. Please check back soon.": "አዳዲስ ምርቶች እና ቅናሾች በቅርቡ ይመጣሉ።",
  "Get to know Biruk Mart": "ስለ ቢሩክ ማርት ይወቁ",
  "Loading Biruk Mart...": "ቢሩክ ማርት በመጫን ላይ...",
  "Loading current offers...": "የአሁኑ ቅናሾች በመጫን ላይ...",
  "Loading Zaki Mart...": "ዛኪ ማርት በመጫን ላይ...",
  "This order was cancelled. Contact customer support if you already sent a transfer.": "ይህ ትዕዛዝ ተሰርዟል። ገንዘብ ካስተላለፉ የደንበኛ ድጋፍን ያግኙ።",
  "Your receipt needs attention. Check the amount and payment details, then upload a new receipt below.": "ደረሰኝዎ ማስተካከያ ይፈልጋል። መጠኑን እና የክፍያ ዝርዝሮችን ያረጋግጡና አዲስ ደረሰኝ ይላኩ።",
  "Your order is pending. Complete payment using the instructions below, then upload your receipt.": "ትዕዛዝዎ በመጠባበቅ ላይ ነው። ከታች ባሉት መመሪያዎች ክፍያ ይፈጽሙና ደረሰኝዎን ይላኩ።",
  "Your order is approved and being prepared. We’ll update this page when it is on the way.": "ትዕዛዝዎ ጸድቆ በመዘጋጀት ላይ ነው። ወደ እርስዎ ሲላክ ይህን ገጽ እናዘምናለን።",
  "Your order is on its way. Revisit this private page to follow any further updates.": "ትዕዛዝዎ በመንገድ ላይ ነው። ለተጨማሪ ዝማኔዎች ይህን የግል ገጽ ይመለሱ።",
  "Bank details are not set up yet. Please contact the store before paying.": "የባንክ ዝርዝሮች ገና አልተዘጋጁም። ከመክፈልዎ በፊት ሱቁን ያግኙ።",
  "Choose how to contact us": "እኛን ለማግኘት ዘዴ ይምረጡ",
  "Pick the channel that works best for you.": "ለእርስዎ የሚስማማውን መንገድ ይምረጡ።",
  "Email": "ኢሜይል",
  "Instagram": "ኢንስታግራም",
  "Facebook": "ፌስቡክ",
  "YouTube": "ዩቲዩብ",
  "Telegram": "ቴሌግራም",
  "Store administration": "የሱቅ አስተዳደር",
  "Sign in to manage products, orders and store settings.": "ምርቶችን፣ ትዕዛዞችን እና የሱቅ ቅንብሮችን ለማስተዳደር ይግቡ።",
  "Admin sign in": "የአስተዳዳሪ መግቢያ",
  "Navigation": "አሰሳ",
  "Products and categories": "ምርቶች እና ምድቦች",
  "Shop by category": "በምድብ ይግዙ",
  "Close menu": "ምናሌውን ዝጋ",
  "Close cart": "ቅርጫቱን ዝጋ",
  "Your private order link is the only way to view its details. Don’t share it publicly.": "የትዕዛዙን ዝርዝሮች ለማየት የግል ሊንክ ብቻ ነው። በይፋ አያጋሩት።",
  "Apply": "ተግብር",
  "Hero slides": "ዋና ስላይዶች",
  "Show slide {count}": "ስላይድ {count} አሳይ",
  "Browsing": "በመመልከት ላይ",
  "Clear selected category": "የተመረጠውን ምድብ አጽዳ",
  "Open Facebook": "ፌስቡክን ክፈት",
  "Shop categories": "ምድቦችን ይግዙ",
  "Remove": "አስወግድ",
  "e.g. 3A1B2C4D": "ለምሳሌ 3A1B2C4D",
  "Selected: {name}": "የተመረጠ፦ {name}",
  "Everyday shopping,": "የዕለት ተዕለት ግዢን፣",
  "made simpler.": "ቀላል እናደርጋለን።",
  "Biruk Mart brings the things you use every day together in one easy-to-explore store. Find groceries, home essentials, personal care, baby needs, pet supplies and digital top-ups.": "ቢሩክ ማርት በየቀኑ የሚጠቀሙባቸውን ነገሮች በቀላሉ በሚመረመር አንድ ሱቅ ያቀርባል። ግሮሰሪ፣ የቤት አስፈላጊ እቃዎች፣ የግል እንክብካቤ፣ የሕፃናት እና የቤት እንስሳት እቃዎችን ያግኙ።",
  "Whether you are topping up the pantry, picking up cleaning supplies or looking for baby and pet essentials, our clear categories help you find what you need without the guesswork. Browse at your own pace and see what is available in the store.": "የምግብ እቃዎችን ሲጨምሩ፣ የጽዳት እቃዎችን ሲወስዱ ወይም ለሕፃናትና ለቤት እንስሳት አስፈላጊ እቃዎችን ሲፈልጉ፣ ግልጽ ምድቦቻችን የሚፈልጉትን ያለ ግምት እንዲያገኙ ያግዛሉ። በሚመችዎት ፍጥነት ይመልከቱ።",
  "Back to the home page": "ወደ መነሻ ገጽ ተመለስ",
  "Biruk Mart offer": "የቢሩክ ማርት ቅናሽ",
  "More ease.": "የበለጠ ቀላልነት።",
  "Less delivery cost.": "ያነሰ የማድረሻ ወጪ።",
  "The requested quantity is too large.": "የተጠየቀው ብዛት ከመጠን በላይ ነው።",
  "Please provide your details and at least one valid product.": "እባክዎ ዝርዝሮችዎን እና ቢያንስ አንድ ትክክለኛ ምርት ያስገቡ።",
  "Please check your name, phone number, and delivery address.": "እባክዎ ስምዎን፣ ስልክ ቁጥርዎን እና የማድረሻ አድራሻዎን ያረጋግጡ።",
  "Enter the 8-character order number from your order page.": "ከትዕዛዝ ገጽዎ የ8 ቁምፊ የትዕዛዝ ቁጥር ያስገቡ።",
  "Enter the last 8 characters of your order number.": "የትዕዛዝ ቁጥርዎን የመጨረሻ 8 ቁምፊዎች ያስገቡ።",
  "We couldn't find that order. Check the number and try again.": "ያ ትዕዛዝ ሊገኝ አልቻለም። ቁጥሩን ያረጋግጡና እንደገና ይሞክሩ።",
  "This order link is invalid. Reopen the private link from your order confirmation.": "ይህ የትዕዛዝ ሊንክ ትክክል አይደለም። ከትዕዛዝ ማረጋገጫዎ የግል ሊንኩን እንደገና ይክፈቱ።",
  "Choose bank transfer or Telebirr before submitting your receipt.": "ደረሰኝዎን ከመላክዎ በፊት የባንክ ዝውውር ወይም ቴሌብር ይምረጡ።",
  "Upload a JPG, PNG, WebP or PDF receipt smaller than 3 MB.": "ከ3 ሜባ ያነሰ JPG፣ PNG፣ WebP ወይም PDF ደረሰኝ ይላኩ።",
  "This order is not currently accepting a receipt. Refresh the page to see its latest status.": "ይህ ትዕዛዝ በአሁኑ ጊዜ ደረሰኝ አይቀበልም። የቅርብ ጊዜ ሁኔታውን ለማየት ገጹን ያድሱ።",
  "Receipt received securely. The store will verify your payment before approving the order.": "ደረሰኙ በደህና ደርሷል። ሱቁ ትዕዛዙን ከማጽደቁ በፊት ክፍያዎን ያረጋግጣል።",
  "We could not save the receipt. Please retry in a moment.": "ደረሰኙን ማስቀመጥ አልቻልንም። እባክዎ በቅርቡ እንደገና ይሞክሩ።",
  "Body Care": "የሰውነት እንክብካቤ",
  "Breakfast and Drinks": "ቁርስ እና መጠጦች",
  "Canned and Long-life": "የታሸጉ እና ረጅም ጊዜ የሚቆዩ",
  "Cleaning and Household": "ጽዳት እና የቤት እቃዎች",
  "Cooking Basics": "መሠረታዊ የምግብ ማብሰያ እቃዎች",
  "Feminine and Baby Care": "የሴቶች እና የሕፃናት እንክብካቤ",
  "Hair Care": "የፀጉር እንክብካቤ",
  "Health and First Aid": "ጤና እና የመጀመሪያ እርዳታ",
  "Soap - Bath": "የመታጠቢያ ሳሙና",
  "Soap - Hand": "የእጅ ሳሙና",
  "Soap - Laundry": "የልብስ ማጠቢያ ሳሙና",
  "Soap - Dish": "የዕቃ ማጠቢያ ሳሙና",
  "Oral Care": "የአፍ እንክብካቤ",
  "Wipes and Tissue": "ዋይፕስ እና ቲሹ",
  "Shaving": "የመላጫ እቃዎች",
  "Sauces and Spreads": "ሶስ እና ለስሚር",
  "Snacks and Sweets": "መክሰስ እና ጣፋጮች",
  "Kitchen and Disposables": "የወጥ ቤት እና የአንድ ጊዜ አገልግሎት እቃዎች",
  "Laundry Accessories": "የልብስ ማጠቢያ መለዋወጫዎች",
  "Household and Everyday": "የቤት እና የዕለት ተዕለት እቃዎች",
  "Stationery and Gifts": "የጽሕፈት መሳሪያዎች እና ስጦታዎች",
  "Pet": "የቤት እንስሳት",
  "Services": "አገልግሎቶች",
  "Pause automatic slides": "ስላይዶችን በራስ-ሰር ማሳየት አቁም",
  "Resume automatic slides": "ስላይዶችን በራስ-ሰር ማሳየት ቀጥል",
  "Order status updated": "የትዕዛዝ ሁኔታ ተዘምኗል",
  "Order updated": "ትዕዛዙ ተዘምኗል",
  "About this store": "ስለ ዚህ ሱቅ",
  "User profile": "የተጠቃሚ መገለጫ",
  "Open navigation menu": "የአሰሳ ምናሌን ክፈት",
  "Main navigation": "ዋና አሰሳ",
  "Biruk Mart home": "የቢሩክ ማርት መነሻ",
  "Contact us on Telegram": "በቴሌግራም ያግኙን",
  "Contact Biruk Mart": "ቢሩክ ማርትን ያግኙ",
  "Contact Biruk Mart on Instagram": "በኢንስታግራም ቢሩክ ማርትን ያግኙ",
  "Contact the owner on Telegram": "ባለቤቱን በቴሌግራም ያግኙ",
  "Add {name} to cart": "{name}ን ወደ ቅርጫት ጨምር",
  "Decrease {name} quantity": "የ{name}ን ብዛት ቀንስ",
  "Increase {name} quantity": "የ{name}ን ብዛት ጨምር",
  "Catalog overview": "የካታሎግ አጠቃላይ እይታ",
  "In stock": "በክምችት አለ",
  "en": "English",
  "am": "አማርኛ",
  "Cancelled": "ተሰርዟል",
};

function interpolate(text: string, values?: Values) {
  if (!values) return text;
  return text.replace(/\{([^}]+)\}/g, (placeholder, key: string) =>
    String(values[key] ?? placeholder),
  );
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

function getLanguageSnapshot(): Language {
  return window.localStorage.getItem(LANGUAGE_STORAGE_KEY) === "am" ? "am" : "en";
}

function getServerLanguageSnapshot(): Language {
  return "en";
}

function subscribeToLanguage(onChange: () => void) {
  languageListeners.add(onChange);
  window.addEventListener("storage", onChange);
  return () => {
    languageListeners.delete(onChange);
    window.removeEventListener("storage", onChange);
  };
}

function saveLanguage(language: Language) {
  window.localStorage.setItem(LANGUAGE_STORAGE_KEY, language);
  languageListeners.forEach((listener) => listener());
}

export function LanguageProvider({ children }: { children: ReactNode }) {
  const language = useSyncExternalStore(subscribeToLanguage, getLanguageSnapshot, getServerLanguageSnapshot);
  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  function toggleLanguage() {
    saveLanguage(language === "en" ? "am" : "en");
  }

  function t(text: string, values?: Values) {
    const seededDescription = text.match(/^Quality (.+) for everyday household needs\.$/);
    const translated = language === "am"
      ? amharic[text] ?? (seededDescription ? `ጥራት ያለው ${seededDescription[1]} ለዕለት ተዕለት የቤት ፍላጎቶች።` : text)
      : text;
    return interpolate(translated, values);
  }

  return (
    <LanguageContext.Provider value={{ language, toggleLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) throw new Error("useLanguage must be used within a LanguageProvider.");
  return context;
}

export function LocalizedText({ text, values }: { text: string; values?: Values }) {
  const { t } = useLanguage();
  return <>{t(text, values)}</>;
}

export function LocalizedDate({
  value,
  prefix,
  style = "medium",
  includeTime = false,
}: {
  value: string;
  prefix?: string;
  style?: "medium" | "long";
  includeTime?: boolean;
}) {
  const { language, t } = useLanguage();
  const date = new Intl.DateTimeFormat(language === "am" ? "am-ET" : "en", {
    dateStyle: style,
    ...(includeTime ? { timeStyle: "short" as const } : {}),
  }).format(new Date(value));
  return <>{prefix ? t(prefix, { date }) : date}</>;
}

export function LanguageSwitcher() {
  const { language, toggleLanguage } = useLanguage();
  return (
    <button
      className="language-switcher"
      type="button"
      onClick={toggleLanguage}
      aria-label={language === "en" ? "Switch to Amharic" : "ወደ እንግሊዝኛ ቀይር"}
      title={language === "en" ? "Switch to Amharic" : "ወደ እንግሊዝኛ ቀይር"}
    >
      {language === "en" ? "አማርኛ" : "English"}
    </button>
  );
}
