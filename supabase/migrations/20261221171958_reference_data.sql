-- Real reference data (not demo data): settings row, course categories, payment methods.

insert into public.app_settings (id) values (true) on conflict (id) do nothing;

insert into public.course_categories (code, name_en, name_ar, sort_order) values
  ('conversation',   'Conversation',          'محادثة',                  10),
  ('grammar',        'Grammar',               'قواعد',                   20),
  ('business',       'Business English',      'الإنجليزية للأعمال',       30),
  ('ielts_toefl',    'IELTS / TOEFL',         'تحضير IELTS / TOEFL',     40),
  ('school_english', 'School English',        'إنجليزي مدرسي',           50),
  ('other',          'Other',                 'أخرى',                    90)
on conflict (code) do nothing;

insert into public.payment_methods (code, name_en, name_ar, sort_order) values
  ('cash',          'Cash',          'نقدًا',        10),
  ('bank_transfer', 'Bank Transfer', 'تحويل بنكي',   20),
  ('visa',          'Visa',          'فيزا',         30),
  ('other',         'Other',         'أخرى',         90)
on conflict (code) do nothing;
