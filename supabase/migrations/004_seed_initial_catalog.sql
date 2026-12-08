-- ============================================================================
-- LAFEYA Optional Seed: Master Data Awal (Cabang, Layanan, Stylist)
-- Jalankan file ini HANYA JIKA Anda ingin mengisi katalog awal LAFEYA ke DB.
-- Aman dijalankan ulang (tidak menduplikasi data berdasarkan nama).
-- ============================================================================

INSERT INTO public.branches (name, address, distance, image, phone, hours)
SELECT v.name, v.address, v.distance, v.image, v.phone, v.hours
FROM (
    VALUES
        ('LAFEYA Senopati', 'Jl. Senopati No. 28, Kebayoran Baru, Jakarta Selatan', '2.1 km', 'https://images.unsplash.com/photo-1560066984-138dadb4c035?auto=format&fit=crop&w=800&q=80', '+62 21 1234 5678', '09:00 - 21:00'),
        ('LAFEYA Kemang', 'Jl. Kemang Raya No. 45, Jakarta Selatan', '3.8 km', 'https://images.unsplash.com/photo-1560066984-138dadb4c035?auto=format&fit=crop&w=800&q=80', '+62 21 2345 6789', '09:00 - 21:00'),
        ('LAFEYA Pondok Indah', 'Jl. Metro Pondok Indah No. 12, Jakarta Selatan', '5.4 km', 'https://images.unsplash.com/photo-1560066984-138dadb4c035?auto=format&fit=crop&w=800&q=80', '+62 21 3456 7890', '09:00 - 21:00')
) AS v(name, address, distance, image, phone, hours)
WHERE NOT EXISTS (SELECT 1 FROM public.branches b WHERE b.name = v.name);

INSERT INTO public.services (name, category, description, price, duration, image, rating, best_seller, sort_order)
SELECT v.name, v.category, v.description, v.price, v.duration, v.image, v.rating, v.best_seller, v.sort_order
FROM (
    VALUES
        ('Precision Cut & Blow Dry', 'Hair Styling', 'Potongan presisi dengan teknik blow dry profesional untuk tampilan rambut sempurna.', 350000, 60, 'https://images.unsplash.com/photo-1521590832167-7b256f7f22d9?auto=format&fit=crop&w=800&q=80', 4.9, false, 12),
        ('Luxury Hair Spa', 'Hair Styling', 'Perawatan rambut mewah dengan serum premium untuk rambut lembut dan berkilau.', 280000, 45, 'https://images.unsplash.com/photo-1521590832167-7b256f7f22d9?auto=format&fit=crop&w=800&q=80', 4.8, false, 11),
        ('Bridal Updo Styling', 'Hair Styling', 'Sanggul bridal elegan yang tahan sepanjang hari untuk momen istimewa Anda.', 850000, 90, 'https://images.unsplash.com/photo-1521590832167-7b256f7f22d9?auto=format&fit=crop&w=800&q=80', 5.0, true, 10),
        ('Premium Hair Coloring', 'Color & Glow', 'Pewarnaan rambut premium dengan produk amonia-free yang lembut dan tahan lama.', 750000, 120, 'https://images.unsplash.com/photo-1560869713-da86bd3e3a85?auto=format&fit=crop&w=800&q=80', 4.9, true, 9),
        ('Balayage Gloss Treatment', 'Color & Glow', 'Teknik balayage dengan gloss treatment untuk gradasi warna natural dan berkilau.', 1200000, 150, 'https://images.unsplash.com/photo-1560869713-da86bd3e3a85?auto=format&fit=crop&w=800&q=80', 4.9, false, 8),
        ('Color Refresh & Toner', 'Color & Glow', 'Penyegaran warna dan toner untuk mempertahankan keindahan warna rambut Anda.', 450000, 60, 'https://images.unsplash.com/photo-1560869713-da86bd3e3a85?auto=format&fit=crop&w=800&q=80', 4.7, false, 7),
        ('Scalp Detox Treatment', 'Scalp Care', 'Detoksifikasi kulit kepala untuk mengangkat kotoran dan minyak berlebih secara mendalam.', 320000, 45, 'https://images.unsplash.com/photo-1556228720-195a672e8a03?auto=format&fit=crop&w=800&q=80', 4.8, false, 6),
        ('Deep Cleansing Scalp Therapy', 'Scalp Care', 'Terapi pembersihan mendalam dengan massage relaksasi untuk kulit kepala sehat.', 380000, 60, 'https://images.unsplash.com/photo-1556228720-195a672e8a03?auto=format&fit=crop&w=800&q=80', 4.7, false, 5),
        ('Hair Growth Serum Infusion', 'Scalp Care', 'Infus serum pertumbuhan rambut dengan teknologi micro-needling untuk hasil optimal.', 520000, 75, 'https://images.unsplash.com/photo-1556228720-195a672e8a03?auto=format&fit=crop&w=800&q=80', 4.9, true, 4),
        ('Manicure & Gel Polish', 'Spa & Nail', 'Manikur mewah dengan aplikasi gel polish tahan lama dan finishing sempurna.', 250000, 60, 'https://images.unsplash.com/photo-1607779097040-269e0db8d9b8?auto=format&fit=crop&w=800&q=80', 4.8, false, 3),
        ('Luxury Pedicure Spa', 'Spa & Nail', 'Pedikur spa mewah dengan perawatan kaki relaksasi dan finishing premium.', 320000, 75, 'https://images.unsplash.com/photo-1607779097040-269e0db8d9b8?auto=format&fit=crop&w=800&q=80', 4.9, true, 2),
        ('Japanese Gel Nail Art', 'Spa & Nail', 'Seni kuku gel Jepang dengan desain eksklusif dan detail presisi tinggi.', 400000, 90, 'https://images.unsplash.com/photo-1607779097040-269e0db8d9b8?auto=format&fit=crop&w=800&q=80', 4.9, false, 1)
) AS v(name, category, description, price, duration, image, rating, best_seller, sort_order)
WHERE NOT EXISTS (SELECT 1 FROM public.services s WHERE s.name = v.name);

INSERT INTO public.stylists (name, specialization, rating, reviews, image, categories)
SELECT v.name, v.specialization, v.rating, v.reviews, v.image, v.categories
FROM (
    VALUES
        ('Putri Maharani', 'Hair Styling Specialist', 4.9, 328, '', ARRAY['Hair Styling']::text[]),
        ('Reza Aditama', 'Color & Glow Expert', 4.8, 256, '', ARRAY['Color & Glow']::text[]),
        ('Sari Dewanti', 'Scalp Care Therapist', 4.7, 189, '', ARRAY['Scalp Care']::text[]),
        ('Maya Anggraini', 'Spa & Nail Artist', 5.0, 412, '', ARRAY['Spa & Nail']::text[]),
        ('Bagas Pratama', 'Senior Hair Stylist', 4.9, 301, '', ARRAY['Hair Styling', 'Color & Glow']::text[]),
        ('Kirana Lestari', 'Bridal Stylist', 5.0, 274, '', ARRAY['Hair Styling']::text[])
) AS v(name, specialization, rating, reviews, image, categories)
WHERE NOT EXISTS (SELECT 1 FROM public.stylists st WHERE st.name = v.name);
