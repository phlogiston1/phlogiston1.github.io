# Notes (for now):
- For new homepage background video: run "format_hero_video.sh [new video path]"
- Sync images with "npm run images:sync"

## Update section photos

1. Open `source_images/<section-id>/`. Drag in the photos to display and remove the originals you want to replace. Slides follow filename order (`2.jpg` before `10.jpg`).
2. Run `npm run images:sync` to preview the changes locally. The script regenerates the WebP files and slideshow URLs and removes unused generated copies.
3. Commit the changes in `source_images/` and push them to `main`. GitHub Pages runs the importer before building and deploying.

To set a section background, include `background` in the source filename (for example, `winter-background.jpg`). The importer uses the first that converts in filename order and leaves these files out of the slideshow. Removing that source photo clears the imported background.

Emptying a source folder removes its generated slideshow. If a folder contains photos and none can be converted, the importer keeps available fallback images locally and stops the GitHub Pages build.

## Fonts:
For Gresczyk Farms, I’d choose **Fraunces for the farm name and headlines, paired with DM Sans for navigation and everyday information**. Fraunces gives “Gresczyk Farms” the warmth of a painted farm sign. DM Sans keeps “Garden center,” “Plan a visit,” and market hours easy to scan on a phone. [Preview the farm name in Fraunces](https://fonts.google.com/specimen/Fraunces?preview.text=Gresczyk%20Farms) · [Preview the menu in DM Sans](https://fonts.google.com/specimen/DM+Sans?preview.text=Garden%20center%20%C2%B7%20Markets%20%C2%B7%20Plan%20a%20visit) [Google Fonts](https://fonts.google.com/specimen/Fraunces?utm_source=chatgpt.com)

| Where | My starting choice |
|---|---|
| Farm name in the top bar | **Fraunces 600**, 22–28 px. Keep it on one line and use the natural letter spacing. |
| Heading over the drone footage | **Fraunces 600**, `clamp(3rem, 7vw, 6.5rem)`, line height `1.05`. Give the footage a dark overlay so the letters hold up as the scene changes. |
| Section headings | **Fraunces 500**, 30–48 px. Use the lighter weight for headings like “At the garden center.” |
| Navigation and buttons | **DM Sans 600**, 16 px. Use sentence case, as in “Plan a visit.” |
| Body, hours, and prices | **DM Sans 400**, 16–18 px, line height `1.5`. Use weight 600 for the day, price, or other detail someone is looking for. |

**If you want a more contemporary, graphic look**, my runner-up is **Bricolage Grotesque 600 + DM Sans**. Bricolage has a bolder silhouette that would suit a farmers’ market poster. For the website, I’d still choose Fraunces: the serif farm name creates a clearer distinction from the menu beside it, especially in the compact mobile header. [Preview the same farm name in Bricolage Grotesque](https://fonts.google.com/specimen/Bricolage+Grotesque?preview.text=Gresczyk%20Farms) [Google Fonts](https://fonts.google.com/specimen/Bricolage%2BGrotesque?utm_source=chatgpt.com)

## Colors:
| Role | CSS variable | Hex | Usage |
|---|---|---|---|
| Page background | `--color-background` | `#171818` | Main page canvas and text on Fresh Leaf buttons |
| Surface | `--color-surface` | `#242626` | Navigation, cards, and menus |
| Text | `--color-text` | `#F2F3EF` | Headings and body copy on dark surfaces |
| Primary accent | `--color-accent` | `#85C982` | Fresh Leaf buttons, active links, and keyboard focus indicators |
| Feature surface | `--color-feature-surface` | `#282329` | Blackberry charcoal panels for seasonal highlights |
| Secondary accent | `--color-feature-accent` | `#C398C6` | Muted plum for feature labels, dates, and small details |

## Sections:
Each section gets:
- a season (date range, can have more than one)
- a priority (integer, lowest = highest priority)
- hide when out of season (true/false)

In season items get sorted by priority then newest, out of season items sorted by priority then nearest date

- Farm store
  - Blurb about farm store
  - Marquee with products
  - Expands to list of products
- Farmer's markets
  - Blurb about farmers markets
  - Button to get directions to Bristol, Collinsville, and Southington
- Garden Center
  - Blurb about garden center
  - Button for directory with products and pricing
- Pumpkins
  - Blurb about pumpkins
  - Button to email? about bulk orders
- Christmas trees
  - Blurb about christmas trees
  - Button to get information about varieties & pricing
- Mums
  - Blurb about mums
  - Button to get information about pricing & that page also has email link for bulk orders
- Wholesale
  - Information about wholesale & contact button
- CSA
  - Info about CSA
  - Nice graphic for pricing vs value
  - sign up button
- Fall Festival
  - Blurb about festival
  - Info on how to sign up as a vendor

- Farm store
- Farmer's markets
- Garden Center
- Pumpkins
- Christmas trees
- Mums
- Wholesale
- CSA
- Fall Festival

Footer:
- Contact information
- Social media links
- Facebook page integration
- Copyright


ordering strategy:

`src/data/sections.json` stores each section's date ranges and its `image_urls` array. List images in slideshow order, or use `[]` for a section without a slideshow image.


# TODO:
- More real images
- Fill in directions links to farmers markets
- Keep wholesale contact button from wrapping
- CSA signup popup
- CSA info popup
- unfix january as the discount thingy
- fix menu dropdown overflow


CSA Info to include:
1. Steps:
  1. Sign up and choose a pickup day [incl list of pickup days]
  2. Pay
  3. Check your email each week for the CSA list incl. what is included, interesting information and recipes
  4. Pick up on your chosen day. [incl info on what to do if you miss a week] [also include the ability to swap]
2. Other benefits
   1. 5% off all farm store items
   2. weekly special item in farm store, discounted only for members
   3. Reusable CSA bag
   4. Exclusive farm events for members
3. Data on last year
