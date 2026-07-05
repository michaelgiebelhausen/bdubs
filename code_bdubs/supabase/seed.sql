-- BDubs seed data (TASK-054/066).
-- ⚠️ COORDINATES ARE PLACEHOLDERS: Ben & Will must replace with real gas dock /
-- marina locations before the first beta weekend (PRD Open Q7). The B&W
-- Detailing pin is the founding advertiser (product-vision §3).

insert into business_pins (lake_id, name, category, lat, lng, blurb, phone)
select l.id, v.name, v.category, v.lat, v.lng, v.blurb, v.phone
from lakes l,
(values
  ('B&W Boat Detailing', 'service', 34.4700, -82.8400,
   'Founded by Ben & Will. Your boat, showroom clean — docked or trailered.', null),
  ('PLACEHOLDER — Gas Dock (Portman Marina area)', 'gas_dock', 34.4419, -82.8207,
   'Fuel on the water. REPLACE COORDS.', null),
  ('PLACEHOLDER — Gas Dock (Big Water Marina area)', 'gas_dock', 34.4130, -82.7620,
   'Fuel on the water. REPLACE COORDS.', null),
  ('PLACEHOLDER — Lakeside Restaurant', 'restaurant', 34.4525, -82.8410,
   'Dock and dine. REPLACE COORDS.', null)
) as v(name, category, lat, lng, blurb, phone)
where l.slug = 'hartwell'
on conflict do nothing;
