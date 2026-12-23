-- Invented demo data. No real products or manufacturers.
insert into components (part_number, name, category, manufacturer, description, weight_g, max_temp_c, published) values
  ('TS-100',  'Thermo Probe 100',        'sensor',     'Nordwerk',  'Temperature probe with a stainless steel tip.',        45,  250, true),
  ('TS-200',  'Thermo Probe 200',        'sensor',     'Nordwerk',  'Longer probe for deep tanks.',                         70,  400, true),
  ('PS-10',   'Pressure Cell 10 bar',    'sensor',     'Alpenmess', 'Pressure sensor for water and oil, up to 10 bar.',     120, 125, true),
  ('PS-40',   'Pressure Cell 40 bar',    'sensor',     'Alpenmess', 'Pressure sensor for hydraulic lines, up to 40 bar.',   135, 125, true),
  ('HS-3',    'Humidity Sensor 3',       'sensor',     'Feldtech',  'Relative humidity and dew point.',                     30,  85,  true),
  ('LA-50',   'Linear Actuator 50 mm',   'actuator',   'Rheinmotor','Electric linear actuator, 50 mm stroke.',              480, 70,  true),
  ('LA-150',  'Linear Actuator 150 mm',  'actuator',   'Rheinmotor','Electric linear actuator, 150 mm stroke.',             760, 70,  true),
  ('RV-8',    'Rotary Valve Drive 8 Nm', 'actuator',   'Feldtech',  'Quarter-turn drive for ball valves.',                  910, 60,  true),
  ('MC-2',    'Motion Controller 2-axis','controller', 'Rheinmotor','Controller for two stepper axes.',                     310, 55,  true),
  ('PLC-16',  'Compact PLC 16 I/O',      'controller', 'Nordwerk',  'Small logic controller with 16 digital channels.',     260, 60,  true),
  ('CN-M12',  'M12 Connector 5-pin',     'connector',  'Alpenmess', 'Circular connector for sensor cables.',                18,  90,  true),
  ('CN-M8',   'M8 Connector 4-pin',      'connector',  'Alpenmess', 'Small circular connector.',                            9,   90,  true),
  ('TS-300X', 'Thermo Probe 300 (draft)','sensor',     'Nordwerk',  'Prototype, data not confirmed yet.',                   80,  600, false),
  ('MC-4X',   'Motion Controller 4-axis (draft)', 'controller', 'Rheinmotor', 'Planned successor of MC-2.',                 420, 55,  false);
