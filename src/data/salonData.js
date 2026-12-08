// LAFEYA — Salon data & helpers

const salonInteriorImage = 'https://images.unsplash.com/photo-1560066984-138dadb4c035?auto=format&fit=crop&w=800&q=80';

export const categoryImages = {
    'Hair Styling': 'https://images.unsplash.com/photo-1521590832167-7b256f7f22d9?auto=format&fit=crop&w=800&q=80',
    'Color & Glow': 'https://images.unsplash.com/photo-1560869713-da86bd3e3a85?auto=format&fit=crop&w=800&q=80',
    'Scalp Care': 'https://images.unsplash.com/photo-1556228720-195a672e8a03?auto=format&fit=crop&w=800&q=80',
    'Spa & Nail': 'https://images.unsplash.com/photo-1607779097040-269e0db8d9b8?auto=format&fit=crop&w=800&q=80',
};

export { salonInteriorImage };

export const categories = [
    { id: 'all', name: 'Semua' },
    { id: 'Hair Styling', name: 'Hair Styling' },
    { id: 'Color & Glow', name: 'Color & Glow' },
    { id: 'Scalp Care', name: 'Scalp Care' },
    { id: 'Spa & Nail', name: 'Spa & Nail' },
];

export const branches = [
    { id: 1, name: 'LAFEYA Senopati', address: 'Jl. Senopati No. 28, Kebayoran Baru, Jakarta Selatan', distance: '2.1 km', image: salonInteriorImage, phone: '+62 21 1234 5678', hours: '09:00 - 21:00' },
    { id: 2, name: 'LAFEYA Kemang', address: 'Jl. Kemang Raya No. 45, Jakarta Selatan', distance: '3.8 km', image: salonInteriorImage, phone: '+62 21 2345 6789', hours: '09:00 - 21:00' },
    { id: 3, name: 'LAFEYA Pondok Indah', address: 'Jl. Metro Pondok Indah No. 12, Jakarta Selatan', distance: '5.4 km', image: salonInteriorImage, phone: '+62 21 3456 7890', hours: '09:00 - 21:00' },
];

export const services = [
    { id: 's1', name: 'Precision Cut & Blow Dry', category: 'Hair Styling', description: 'Potongan presisi dengan teknik blow dry profesional untuk tampilan rambut sempurna.', duration: 60, price: 350000, rating: 4.9, bestSeller: false, image: categoryImages['Hair Styling'] },
    { id: 's2', name: 'Luxury Hair Spa', category: 'Hair Styling', description: 'Perawatan rambut mewah dengan serum premium untuk rambut lembut dan berkilau.', duration: 45, price: 280000, rating: 4.8, bestSeller: false, image: categoryImages['Hair Styling'] },
    { id: 's3', name: 'Bridal Updo Styling', category: 'Hair Styling', description: 'Sanggul bridal elegan yang tahan sepanjang hari untuk momen istimewa Anda.', duration: 90, price: 850000, rating: 5.0, bestSeller: true, image: categoryImages['Hair Styling'] },
    { id: 's4', name: 'Premium Hair Coloring', category: 'Color & Glow', description: 'Pewarnaan rambut premium dengan produk amonia-free yang lembut dan tahan lama.', duration: 120, price: 750000, rating: 4.9, bestSeller: true, image: categoryImages['Color & Glow'] },
    { id: 's5', name: 'Balayage Gloss Treatment', category: 'Color & Glow', description: 'Teknik balayage dengan gloss treatment untuk gradasi warna natural dan berkilau.', duration: 150, price: 1200000, rating: 4.9, bestSeller: false, image: categoryImages['Color & Glow'] },
    { id: 's6', name: 'Color Refresh & Toner', category: 'Color & Glow', description: 'Penyegaran warna dan toner untuk mempertahankan keindahan warna rambut Anda.', duration: 60, price: 450000, rating: 4.7, bestSeller: false, image: categoryImages['Color & Glow'] },
    { id: 's7', name: 'Scalp Detox Treatment', category: 'Scalp Care', description: 'Detoksifikasi kulit kepala untuk mengangkat kotoran dan minyak berlebih secara mendalam.', duration: 45, price: 320000, rating: 4.8, bestSeller: false, image: categoryImages['Scalp Care'] },
    { id: 's8', name: 'Deep Cleansing Scalp Therapy', category: 'Scalp Care', description: 'Terapi pembersihan mendalam dengan massage relaksasi untuk kulit kepala sehat.', duration: 60, price: 380000, rating: 4.7, bestSeller: false, image: categoryImages['Scalp Care'] },
    { id: 's9', name: 'Hair Growth Serum Infusion', category: 'Scalp Care', description: 'Infus serum pertumbuhan rambut dengan teknologi micro-needling untuk hasil optimal.', duration: 75, price: 520000, rating: 4.9, bestSeller: true, image: categoryImages['Scalp Care'] },
    { id: 's10', name: 'Manicure & Gel Polish', category: 'Spa & Nail', description: 'Manikur mewah dengan aplikasi gel polish tahan lama dan finishing sempurna.', duration: 60, price: 250000, rating: 4.8, bestSeller: false, image: categoryImages['Spa & Nail'] },
    { id: 's11', name: 'Luxury Pedicure Spa', category: 'Spa & Nail', description: 'Pedikur spa mewah dengan perawatan kaki relaksasi dan finishing premium.', duration: 75, price: 320000, rating: 4.9, bestSeller: true, image: categoryImages['Spa & Nail'] },
    { id: 's12', name: 'Japanese Gel Nail Art', category: 'Spa & Nail', description: 'Seni kuku gel Jepang dengan desain eksklusif dan detail presisi tinggi.', duration: 90, price: 400000, rating: 4.9, bestSeller: false, image: categoryImages['Spa & Nail'] },
];

export const stylists = [
    { id: 'st1', name: 'Putri Maharani', specialization: 'Hair Styling Specialist', rating: 4.9, reviews: 328, image: '', categories: ['Hair Styling'] },
    { id: 'st2', name: 'Reza Aditama', specialization: 'Color & Glow Expert', rating: 4.8, reviews: 256, image: '', categories: ['Color & Glow'] },
    { id: 'st3', name: 'Sari Dewanti', specialization: 'Scalp Care Therapist', rating: 4.7, reviews: 189, image: '', categories: ['Scalp Care'] },
    { id: 'st4', name: 'Maya Anggraini', specialization: 'Spa & Nail Artist', rating: 5.0, reviews: 412, image: '', categories: ['Spa & Nail'] },
    { id: 'st5', name: 'Bagas Pratama', specialization: 'Senior Hair Stylist', rating: 4.9, reviews: 301, image: '', categories: ['Hair Styling', 'Color & Glow'] },
    { id: 'st6', name: 'Kirana Lestari', specialization: 'Bridal Stylist', rating: 5.0, reviews: 274, image: '', categories: ['Hair Styling'] },
];

export const timeSlots = ['09:00', '10:00', '11:00', '13:00', '14:00', '15:00', '16:00', '17:00'];

export function getUnavailableSlots(dateStr) {
    if (!dateStr) return [];
    const seed = dateStr.split('-').reduce((a, b) => a + parseInt(b, 10), 0);
    const pool = [...timeSlots];
    const unavailable = [];
    for (let i = 0; i < 2; i++) {
        const idx = (seed * (i + 3)) % pool.length;
        unavailable.push(pool.splice(idx, 1)[0]);
    }
    return unavailable;
}

export function formatRupiah(n) {
    return 'Rp ' + (n || 0).toLocaleString('id-ID');
}

export function formatDuration(min) {
    if (!min) return '';
    if (min < 60) return `${min} menit`;
    const h = Math.floor(min / 60);
    const m = min % 60;
    return m ? `${h} jam ${m} menit` : `${h} jam`;
}

export function getNextDays(count = 10) {
    const days = [];
    const today = new Date();
    const dayNames = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
    for (let i = 0; i < count; i++) {
        const d = new Date(today);
        d.setDate(today.getDate() + i);
        const yyyy = d.getFullYear();
        const mm = String(d.getMonth() + 1).padStart(2, '0');
        const dd = String(d.getDate()).padStart(2, '0');
        days.push({
            date: `${yyyy}-${mm}-${dd}`,
            dayName: dayNames[d.getDay()],
            dayNum: d.getDate(),
            month: monthNames[d.getMonth()],
            isToday: i === 0,
        });
    }
    return days;
}

export function formatDateLong(dateStr) {
    if (!dateStr) return '';
    const d = new Date(dateStr + 'T00:00:00');
    const dayNames = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
    const monthNames = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
    return `${dayNames[d.getDay()]}, ${d.getDate()} ${monthNames[d.getMonth()]} ${d.getFullYear()}`;
}

export function generateQueueNumber() {
    const num = Math.floor(Math.random() * 80) + 10;
    return `A-${String(num).padStart(3, '0')}`;
}

export function getGreeting() {
    const h = new Date().getHours();
    if (h < 11) return 'Selamat Pagi';
    if (h < 15) return 'Selamat Siang';
    if (h < 19) return 'Selamat Sore';
    return 'Selamat Malam';
}