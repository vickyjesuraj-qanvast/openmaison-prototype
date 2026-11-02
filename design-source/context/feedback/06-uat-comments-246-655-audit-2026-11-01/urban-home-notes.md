# Urban Home: notes straight from the studio owner and designers (screenshots Vicky shared, 2026-11-01)

These are 1.0 notes, transcribed. The ids are for cross-referencing.

- **G-1 · Process:** they asked to be shown mockups before anything is built.
- **G-2 · General:** the product is overwhelming, with a lot of information everywhere (Dashboard, Leads, Quotes). Can we simplify?

## Quotes

- **Q-0 · General:** Quotes has to be easier. Excel is easy. As soon as you open it, it's overwhelming; the first impression is that it
  isn't intuitive.

### New features 1.0 developed for them, with their feedback

- **Q-N1** The internal workspace and the external output are "demarcated" to match their quote. Another studio (Spaces) has the same.
  - Note: show different columns too.
  - Their feedback: are internal columns needed at all, since there is a PDF preview?
- **Q-N2** Highlight columns for clarity.
- **Q-N3** Build-up rows / products.
  - Their feedback: these should be available in the same workspace, not in a drawer.
- **Q-N4** Sub-lines.
  - Their feedback: complex.
- **Q-N5** E0 and E1 pricing.
  - These are two types of plywood, and they apply only to the carpentry category, so the pricing has to be restricted to that area or
    category. Today it appears on every category header.
  - It affects the subtotal and the final quote total, and the design has to handle that.
  - Optional prices may also have an E0 and an E1 price.
- **Q-N6** One common place to enter the home's areas, in different units. These areas are referenced in calculations.
  - Their feedback: quite complex, especially referencing a saved area. Clicking the ruler opens the edit / add item drawer.
- **Q-N7** Quote revisions UI. 1.0 patched something together and now has their feedback. They want designers to explain what has changed,
  because highlighting each type of change for the homeowner can be very overwhelming.
  - **a.** Keep the R1, R2, R3 dates and labels at the top.
  - **b.** Show changes by marking R1, R2, etc. at the extreme left of the quote. No colours, because they use colours for specific items.
  - **c.** Highlight the numbering column only for revisions.

### Still to be built

- **Q-B1** [or reviewed] Some types of change have a set text colour. Their key:
  - blue = optional items;
  - green = E1 pricing;
  - red = struck-off items (in a revision).
- **Q-B2** [after the client clarifies] Designers shouldn't change the payment terms. They can only pick from options an admin sets, or the
  terms may be automated from the quote amount. Changing them needs approval, so this needs an approval flow and a change to the left pane.
  Several studios ask for this.
- **Q-B3** One common place to enter a markup % or markup multiplier.
  - Apply a markup % to a whole category, and change it per product when needed.
  - Today they enter it at the top of the internal workspace and keep referencing that cell.
  - They also want a default per category, applied automatically for designers so there are fewer mistakes, but still overridable.
- **Q-B4** [after the client clarifies] A contractor list in column A, which seems to be an internal column.
- **Q-B5** Verification flow:
  - **a. Who verifies.** Manager verification or approval isn't needed.
    - With 2 designers on a project, the request goes to the designer who isn't the creator.
    - With 3 people, the requester picks who to send it to.
    - A solo designer can self-verify (the system checks a few things and gives warnings) or send it to a manager.
    - A question was raised: should roles be set per project?
  - **b. What the verifier checks** must be very clear, with clear warnings:
    - cost in one colour and sell in another;
    - the overall margin and low-margin products highlighted, or a change from their margin defaults;
    - flag an empty price anywhere, or CP = SP.
  - **c. Automatic system verification** (margin, pricing) would be great.
    - 1.0's "add pricing" alert shows during work and isn't noticeable. It should show when sending for verification or system
      verification.
    - Internal note: it also doesn't work for some product types and categories, such as lump sum.

### General feedback on quotes

- **Q-G1** Make the working area more visible, with a clear split between internal and external.
- **Q-G2** Make the lines more obvious.
- **Q-G3** Bold or highlight category headers so they're easy to work with.

## Leads

- **L-1** "I see so many things. Please simplify." (the Leads screen)

## Contractors (Beta)

They'll review it and send feedback before anything is built. What they shared so far:

- **C-1** Show contractor availability while assigning.
- **C-2** The Contractor dashboard has too many words. Simplify: the job is to see who is free and who isn't, so site info isn't needed.
  It's very complicated.
- **C-3** Internal: explain row 413 in the UAT comments sheet.

## Projects

- **P-1** A mobile view for Projects, especially the Gantt chart, since users mostly use it on the go. They may also want to share the
  Gantt chart with homeowners. Are these built?

## Others

- **O-1** Clearly separate files shared with the homeowner from internal ones. They suggested two separate folders. Design and product
  need to decide which modules this affects; Leads and Projects at least.
- **O-2** General: concerns about what homeowners will see. Visually, make it very clear what's shared and what isn't. What's the impact on
  each module?
