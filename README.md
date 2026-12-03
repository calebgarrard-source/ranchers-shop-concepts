# Texas Ranchers shop concepts

A landing-page template for every ad, and six homepage concepts for [shop.ranchers.com](https://shop.ranchers.com), each with its own landing pages for the holiday ads. Everything is built from renders of the real merch with the team's marks, type and textures. These are test pages only: nothing on the live store has changed.

**Live pages:** https://calebgarrard-source.github.io/ranchers-shop-concepts/

| Concept | Link | What to try |
| --- | --- | --- |
| Every Season | https://calebgarrard-source.github.io/ranchers-shop-concepts/every-season/ | Load animation, the rotating hero, the shop-the-lineup grid, the marquee |
| Try the Look | https://calebgarrard-source.github.io/ranchers-shop-concepts/try-the-look/ | Drag or swipe the ring, tap a look, tap pins, pick sizes, add a full look |
| The Rail | https://calebgarrard-source.github.io/ranchers-shop-concepts/the-rail/ | Hover along the rail, click a top, use the arrows or keyboard (desktop) |
| Lookbook | https://calebgarrard-source.github.io/ranchers-shop-concepts/lookbook/ | The hero slides and arrows, the lineup carousel, shop by category and color |
| Collections | https://calebgarrard-source.github.io/ranchers-shop-concepts/collections/ | The men's and women's tabs, the detail bands, the category tiles |
| Clubhouse | https://calebgarrard-source.github.io/ranchers-shop-concepts/clubhouse/ | The hero cards, render cards that turn on hover, and a product page for every item with five angles and a 360 per color |

## The landing-page template

One template drives a page for each of the seven motion ads, at `landing/<ad>/`: official-jersey, four-colors, build-the-fit, offseason, stay-cold, five-stars and gift. `landing/` lists every ad in both views with both hooks. The first phone screen holds the ad's hook, five angles and a 360 of the product, the price, named colors, sizes and the add-to-cart button, with free shipping and returns right under it. A sticky add-to-cart bar follows below the fold, then one real team photo, the product details, complete the look, and shipping, returns and sizing answers. Each ad is one entry in `options/landing/build/ads.json`; titles, prices, sizes, colors and stock come from the store data at build time.

In this prototype the button opens the product page on shop.ranchers.com with the chosen color and size selected. A Shopify version would add to cart on the page.

## Concept landing pages

Each concept has a page for each ad in the holiday ad sets, at `<concept>/lp/official-jersey/`, `<concept>/lp/stay-cold/` and `<concept>/lp/gift/`. The page reads the link the way it would read a real ad click:

- `utm_content=hook_a` or `hook_b` sets the opening headline to the ad's hook.
- `utm_term` is the ad set name. One containing "Visitors" or "engagers" gets the returning-visitor view (straight to buying, with the free-shipping deadline); anything else gets the new-visitor view (who the team is and why to buy).

The front page has a tester that builds these links for you. Store buttons carry the parameters on to shop.ranchers.com, and the tester marks them `utm_source=concept_test` so test visits are easy to filter out.

Notes for testers:
- Product links open the real product pages. The Try the Look bag is a shortlist stored in your browser; no order or payment happens here.
- The landing pages are built for phones first. Open them on a phone, or narrow your browser window.
- The Rail scales as one picture, so it reads best on a laptop or larger.
- Type is the team's own: headlines in Solano Gothic MVB (used under the team's web licence), labels and body in Sweet Square Pro and Sweet Sans Pro from the team's Adobe Fonts kit.

#RideTall
