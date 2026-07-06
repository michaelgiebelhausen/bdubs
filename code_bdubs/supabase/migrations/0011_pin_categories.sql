-- BDubs migration 0011: widen business_pin categories to cover real Hartwell
-- landmarks (boat ramps, beach hangouts) supplied by the founders at go-live.
alter table business_pins drop constraint if exists business_pins_category_check;
alter table business_pins add constraint business_pins_category_check
  check (category in ('gas_dock','marina','restaurant','service','ramp','beach'));
