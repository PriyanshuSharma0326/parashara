/**
 * Lightweight 100% offline dataset of major Indian and global cities with coordinates
 * and IANA timezone identifiers so birth location lookup never contacts a third-party API.
 */
export const CITIES = [
    // --- India ---
    { id: "in-delhi", name: "New Delhi", region: "Delhi", country: "India", lat: 28.6139, lng: 77.209, timezone: "Asia/Kolkata" },
    { id: "in-mumbai", name: "Mumbai", region: "Maharashtra", country: "India", lat: 19.076, lng: 72.8777, timezone: "Asia/Kolkata" },
    { id: "in-bengaluru", name: "Bengaluru", region: "Karnataka", country: "India", lat: 12.9716, lng: 77.5946, timezone: "Asia/Kolkata" },
    { id: "in-kolkata", name: "Kolkata", region: "West Bengal", country: "India", lat: 22.5726, lng: 88.3639, timezone: "Asia/Kolkata" },
    { id: "in-chennai", name: "Chennai", region: "Tamil Nadu", country: "India", lat: 13.0827, lng: 80.2707, timezone: "Asia/Kolkata" },
    { id: "in-hyderabad", name: "Hyderabad", region: "Telangana", country: "India", lat: 17.385, lng: 78.4867, timezone: "Asia/Kolkata" },
    { id: "in-pune", name: "Pune", region: "Maharashtra", country: "India", lat: 18.5204, lng: 73.8567, timezone: "Asia/Kolkata" },
    { id: "in-ahmedabad", name: "Ahmedabad", region: "Gujarat", country: "India", lat: 23.0225, lng: 72.5714, timezone: "Asia/Kolkata" },
    { id: "in-jaipur", name: "Jaipur", region: "Rajasthan", country: "India", lat: 26.9124, lng: 75.7873, timezone: "Asia/Kolkata" },
    { id: "in-lucknow", name: "Lucknow", region: "Uttar Pradesh", country: "India", lat: 26.8467, lng: 80.9462, timezone: "Asia/Kolkata" },
    { id: "in-varanasi", name: "Varanasi", region: "Uttar Pradesh", country: "India", lat: 25.3176, lng: 82.9739, timezone: "Asia/Kolkata" },
    { id: "in-prayagraj", name: "Prayagraj (Allahabad)", region: "Uttar Pradesh", country: "India", lat: 25.4358, lng: 81.8463, timezone: "Asia/Kolkata" },
    { id: "in-kanpur", name: "Kanpur", region: "Uttar Pradesh", country: "India", lat: 26.4499, lng: 80.3319, timezone: "Asia/Kolkata" },
    { id: "in-agra", name: "Agra", region: "Uttar Pradesh", country: "India", lat: 27.1767, lng: 78.0081, timezone: "Asia/Kolkata" },
    { id: "in-noida", name: "Noida", region: "Uttar Pradesh", country: "India", lat: 28.5355, lng: 77.391, timezone: "Asia/Kolkata" },
    { id: "in-gurugram", name: "Gurugram", region: "Haryana", country: "India", lat: 28.4595, lng: 77.0266, timezone: "Asia/Kolkata" },
    { id: "in-chandigarh", name: "Chandigarh", region: "Chandigarh", country: "India", lat: 30.7333, lng: 76.7794, timezone: "Asia/Kolkata" },
    { id: "in-amritsar", name: "Amritsar", region: "Punjab", country: "India", lat: 31.634, lng: 74.8723, timezone: "Asia/Kolkata" },
    { id: "in-ludhiana", name: "Ludhiana", region: "Punjab", country: "India", lat: 30.901, lng: 75.8573, timezone: "Asia/Kolkata" },
    { id: "in-shimla", name: "Shimla", region: "Himachal Pradesh", country: "India", lat: 31.1048, lng: 77.1734, timezone: "Asia/Kolkata" },
    { id: "in-dehradun", name: "Dehradun", region: "Uttarakhand", country: "India", lat: 30.3165, lng: 78.0322, timezone: "Asia/Kolkata" },
    { id: "in-rishikesh", name: "Rishikesh", region: "Uttarakhand", country: "India", lat: 30.0869, lng: 78.2676, timezone: "Asia/Kolkata" },
    { id: "in-haridwar", name: "Haridwar", region: "Uttarakhand", country: "India", lat: 29.9457, lng: 78.1642, timezone: "Asia/Kolkata" },
    { id: "in-srinagar", name: "Srinagar", region: "Jammu & Kashmir", country: "India", lat: 34.0837, lng: 74.7973, timezone: "Asia/Kolkata" },
    { id: "in-jammu", name: "Jammu", region: "Jammu & Kashmir", country: "India", lat: 32.7266, lng: 74.857, timezone: "Asia/Kolkata" },
    { id: "in-bhopal", name: "Bhopal", region: "Madhya Pradesh", country: "India", lat: 23.2599, lng: 77.4126, timezone: "Asia/Kolkata" },
    { id: "in-indore", name: "Indore", region: "Madhya Pradesh", country: "India", lat: 22.7196, lng: 75.8577, timezone: "Asia/Kolkata" },
    { id: "in-ujjain", name: "Ujjain", region: "Madhya Pradesh", country: "India", lat: 23.1765, lng: 75.7885, timezone: "Asia/Kolkata" },
    { id: "in-gwalior", name: "Gwalior", region: "Madhya Pradesh", country: "India", lat: 26.2183, lng: 78.1828, timezone: "Asia/Kolkata" },
    { id: "in-jabalpur", name: "Jabalpur", region: "Madhya Pradesh", country: "India", lat: 23.1815, lng: 79.9864, timezone: "Asia/Kolkata" },
    { id: "in-raipur", name: "Raipur", region: "Chhattisgarh", country: "India", lat: 21.2514, lng: 81.6296, timezone: "Asia/Kolkata" },
    { id: "in-nagpur", name: "Nagpur", region: "Maharashtra", country: "India", lat: 21.1458, lng: 79.0882, timezone: "Asia/Kolkata" },
    { id: "in-nashik", name: "Nashik", region: "Maharashtra", country: "India", lat: 19.9975, lng: 73.7898, timezone: "Asia/Kolkata" },
    { id: "in-surat", name: "Surat", region: "Gujarat", country: "India", lat: 21.1702, lng: 72.8311, timezone: "Asia/Kolkata" },
    { id: "in-vadodara", name: "Vadodara", region: "Gujarat", country: "India", lat: 22.3072, lng: 73.1812, timezone: "Asia/Kolkata" },
    { id: "in-rajkot", name: "Rajkot", region: "Gujarat", country: "India", lat: 22.3039, lng: 70.8022, timezone: "Asia/Kolkata" },
    { id: "in-porbandar", name: "Porbandar", region: "Gujarat", country: "India", lat: 21.6417, lng: 69.6293, timezone: "Asia/Kolkata" },
    { id: "in-udaipur", name: "Udaipur", region: "Rajasthan", country: "India", lat: 24.5854, lng: 73.7125, timezone: "Asia/Kolkata" },
    { id: "in-jodhpur", name: "Jodhpur", region: "Rajasthan", country: "India", lat: 26.2389, lng: 73.0243, timezone: "Asia/Kolkata" },
    { id: "in-kota", name: "Kota", region: "Rajasthan", country: "India", lat: 25.2138, lng: 75.8648, timezone: "Asia/Kolkata" },
    { id: "in-patna", name: "Patna", region: "Bihar", country: "India", lat: 25.5941, lng: 85.1376, timezone: "Asia/Kolkata" },
    { id: "in-ranchi", name: "Ranchi", region: "Jharkhand", country: "India", lat: 23.3441, lng: 85.3096, timezone: "Asia/Kolkata" },
    { id: "in-bhubaneswar", name: "Bhubaneswar", region: "Odisha", country: "India", lat: 20.2961, lng: 85.8245, timezone: "Asia/Kolkata" },
    { id: "in-puri", name: "Puri", region: "Odisha", country: "India", lat: 19.8135, lng: 85.8312, timezone: "Asia/Kolkata" },
    { id: "in-guwahati", name: "Guwahati", region: "Assam", country: "India", lat: 26.1445, lng: 91.7362, timezone: "Asia/Kolkata" },
    { id: "in-shillong", name: "Shillong", region: "Meghalaya", country: "India", lat: 25.5788, lng: 91.8933, timezone: "Asia/Kolkata" },
    { id: "in-gangtok", name: "Gangtok", region: "Sikkim", country: "India", lat: 27.3389, lng: 88.6065, timezone: "Asia/Kolkata" },
    { id: "in-imphal", name: "Imphal", region: "Manipur", country: "India", lat: 24.817, lng: 93.9368, timezone: "Asia/Kolkata" },
    { id: "in-panaji", name: "Panaji", region: "Goa", country: "India", lat: 15.4909, lng: 73.8278, timezone: "Asia/Kolkata" },
    { id: "in-kochi", name: "Kochi", region: "Kerala", country: "India", lat: 9.9312, lng: 76.2673, timezone: "Asia/Kolkata" },
    { id: "in-thiruvananthapuram", name: "Thiruvananthapuram", region: "Kerala", country: "India", lat: 8.5241, lng: 76.9366, timezone: "Asia/Kolkata" },
    { id: "in-kozhikode", name: "Kozhikode", region: "Kerala", country: "India", lat: 11.2588, lng: 75.7804, timezone: "Asia/Kolkata" },
    { id: "in-coimbatore", name: "Coimbatore", region: "Tamil Nadu", country: "India", lat: 11.0168, lng: 76.9558, timezone: "Asia/Kolkata" },
    { id: "in-madurai", name: "Madurai", region: "Tamil Nadu", country: "India", lat: 9.9252, lng: 78.1198, timezone: "Asia/Kolkata" },
    { id: "in-puducherry", name: "Puducherry", region: "Puducherry", country: "India", lat: 11.9416, lng: 79.8083, timezone: "Asia/Kolkata" },
    { id: "in-mysuru", name: "Mysuru", region: "Karnataka", country: "India", lat: 12.2958, lng: 76.6394, timezone: "Asia/Kolkata" },
    { id: "in-mangaluru", name: "Mangaluru", region: "Karnataka", country: "India", lat: 12.9141, lng: 74.856, timezone: "Asia/Kolkata" },
    { id: "in-visakhapatnam", name: "Visakhapatnam", region: "Andhra Pradesh", country: "India", lat: 17.6868, lng: 83.2185, timezone: "Asia/Kolkata" },
    { id: "in-vijayawada", name: "Vijayawada", region: "Andhra Pradesh", country: "India", lat: 16.5062, lng: 80.648, timezone: "Asia/Kolkata" },
    { id: "in-tirupati", name: "Tirupati", region: "Andhra Pradesh", country: "India", lat: 13.6288, lng: 79.4192, timezone: "Asia/Kolkata" },
    { id: "in-ayodhya", name: "Ayodhya", region: "Uttar Pradesh", country: "India", lat: 26.7922, lng: 82.1998, timezone: "Asia/Kolkata" },
    { id: "in-mathura", name: "Mathura", region: "Uttar Pradesh", country: "India", lat: 27.4924, lng: 77.6737, timezone: "Asia/Kolkata" },

    // --- South Asia ---
    { id: "np-kathmandu", name: "Kathmandu", region: "Bagmati", country: "Nepal", lat: 27.7172, lng: 85.324, timezone: "Asia/Kathmandu" },
    { id: "lk-colombo", name: "Colombo", region: "Western", country: "Sri Lanka", lat: 6.9271, lng: 79.8612, timezone: "Asia/Colombo" },
    { id: "bd-dhaka", name: "Dhaka", region: "Dhaka", country: "Bangladesh", lat: 23.8103, lng: 90.4125, timezone: "Asia/Dhaka" },
    { id: "pk-karachi", name: "Karachi", region: "Sindh", country: "Pakistan", lat: 24.8607, lng: 67.0011, timezone: "Asia/Karachi" },
    { id: "pk-lahore", name: "Lahore", region: "Punjab", country: "Pakistan", lat: 31.5204, lng: 74.3587, timezone: "Asia/Karachi" },

    // --- North America ---
    { id: "us-nyc", name: "New York", region: "New York", country: "United States", lat: 40.7128, lng: -74.006, timezone: "America/New_York" },
    { id: "us-la", name: "Los Angeles", region: "California", country: "United States", lat: 34.0522, lng: -118.2437, timezone: "America/Los_Angeles" },
    { id: "us-sf", name: "San Francisco", region: "California", country: "United States", lat: 37.7749, lng: -122.4194, timezone: "America/Los_Angeles" },
    { id: "us-sanjose", name: "San Jose", region: "California", country: "United States", lat: 37.3382, lng: -121.8863, timezone: "America/Los_Angeles" },
    { id: "us-chicago", name: "Chicago", region: "Illinois", country: "United States", lat: 41.8781, lng: -87.6298, timezone: "America/Chicago" },
    { id: "us-houston", name: "Houston", region: "Texas", country: "United States", lat: 29.7604, lng: -95.3698, timezone: "America/Chicago" },
    { id: "us-dallas", name: "Dallas", region: "Texas", country: "United States", lat: 32.7767, lng: -96.797, timezone: "America/Chicago" },
    { id: "us-austin", name: "Austin", region: "Texas", country: "United States", lat: 30.2672, lng: -97.7431, timezone: "America/Chicago" },
    { id: "us-seattle", name: "Seattle", region: "Washington", country: "United States", lat: 47.6062, lng: -122.3321, timezone: "America/Los_Angeles" },
    { id: "us-boston", name: "Boston", region: "Massachusetts", country: "United States", lat: 42.3601, lng: -71.0589, timezone: "America/New_York" },
    { id: "us-dc", name: "Washington, D.C.", region: "District of Columbia", country: "United States", lat: 38.9072, lng: -77.0369, timezone: "America/New_York" },
    { id: "us-atlanta", name: "Atlanta", region: "Georgia", country: "United States", lat: 33.749, lng: -84.388, timezone: "America/New_York" },
    { id: "us-miami", name: "Miami", region: "Florida", country: "United States", lat: 25.7617, lng: -80.1918, timezone: "America/New_York" },
    { id: "us-denver", name: "Denver", region: "Colorado", country: "United States", lat: 39.7392, lng: -104.9903, timezone: "America/Denver" },
    { id: "us-phoenix", name: "Phoenix", region: "Arizona", country: "United States", lat: 33.4484, lng: -112.074, timezone: "America/Phoenix" },
    { id: "us-honolulu", name: "Honolulu", region: "Hawaii", country: "United States", lat: 21.3069, lng: -157.8583, timezone: "Pacific/Honolulu" },
    { id: "ca-toronto", name: "Toronto", region: "Ontario", country: "Canada", lat: 43.6532, lng: -79.3832, timezone: "America/Toronto" },
    { id: "ca-vancouver", name: "Vancouver", region: "British Columbia", country: "Canada", lat: 49.2827, lng: -123.1207, timezone: "America/Vancouver" },
    { id: "ca-montreal", name: "Montreal", region: "Quebec", country: "Canada", lat: 45.5017, lng: -73.5673, timezone: "America/Toronto" },
    { id: "ca-calgary", name: "Calgary", region: "Alberta", country: "Canada", lat: 51.0447, lng: -114.0719, timezone: "America/Edmonton" },
    { id: "mx-cdmx", name: "Mexico City", region: "CDMX", country: "Mexico", lat: 19.4326, lng: -99.1332, timezone: "America/Mexico_City" },

    // --- Europe ---
    { id: "gb-london", name: "London", region: "England", country: "United Kingdom", lat: 51.5074, lng: -0.1278, timezone: "Europe/London" },
    { id: "gb-manchester", name: "Manchester", region: "England", country: "United Kingdom", lat: 53.4808, lng: -2.2426, timezone: "Europe/London" },
    { id: "gb-edinburgh", name: "Edinburgh", region: "Scotland", country: "United Kingdom", lat: 55.9533, lng: -3.1883, timezone: "Europe/London" },
    { id: "ie-dublin", name: "Dublin", region: "Leinster", country: "Ireland", lat: 53.3498, lng: -6.2603, timezone: "Europe/Dublin" },
    { id: "fr-paris", name: "Paris", region: "Île-de-France", country: "France", lat: 48.8566, lng: 2.3522, timezone: "Europe/Paris" },
    { id: "de-berlin", name: "Berlin", region: "Berlin", country: "Germany", lat: 52.52, lng: 13.405, timezone: "Europe/Berlin" },
    { id: "de-munich", name: "Munich", region: "Bavaria", country: "Germany", lat: 48.1351, lng: 11.582, timezone: "Europe/Berlin" },
    { id: "de-frankfurt", name: "Frankfurt", region: "Hesse", country: "Germany", lat: 50.1109, lng: 8.6821, timezone: "Europe/Berlin" },
    { id: "nl-amsterdam", name: "Amsterdam", region: "North Holland", country: "Netherlands", lat: 52.3676, lng: 4.9041, timezone: "Europe/Amsterdam" },
    { id: "ch-zurich", name: "Zurich", region: "Zurich", country: "Switzerland", lat: 47.3769, lng: 8.5417, timezone: "Europe/Zurich" },
    { id: "ch-geneva", name: "Geneva", region: "Geneva", country: "Switzerland", lat: 46.2044, lng: 6.1432, timezone: "Europe/Zurich" },
    { id: "es-madrid", name: "Madrid", region: "Madrid", country: "Spain", lat: 40.4168, lng: -3.7038, timezone: "Europe/Madrid" },
    { id: "es-barcelona", name: "Barcelona", region: "Catalonia", country: "Spain", lat: 41.3874, lng: 2.1686, timezone: "Europe/Madrid" },
    { id: "pt-lisbon", name: "Lisbon", region: "Lisbon", country: "Portugal", lat: 38.7223, lng: -9.1393, timezone: "Europe/Lisbon" },
    { id: "it-rome", name: "Rome", region: "Lazio", country: "Italy", lat: 41.9028, lng: 12.4964, timezone: "Europe/Rome" },
    { id: "it-milan", name: "Milan", region: "Lombardy", country: "Italy", lat: 45.4642, lng: 9.19, timezone: "Europe/Rome" },
    { id: "at-vienna", name: "Vienna", region: "Vienna", country: "Austria", lat: 48.2082, lng: 16.3738, timezone: "Europe/Vienna" },
    { id: "se-stockholm", name: "Stockholm", region: "Stockholm", country: "Sweden", lat: 59.3293, lng: 18.0686, timezone: "Europe/Stockholm" },
    { id: "no-oslo", name: "Oslo", region: "Oslo", country: "Norway", lat: 59.9139, lng: 10.7522, timezone: "Europe/Oslo" },
    { id: "dk-copenhagen", name: "Copenhagen", region: "Capital Region", country: "Denmark", lat: 55.6761, lng: 12.5683, timezone: "Europe/Copenhagen" },
    { id: "fi-helsinki", name: "Helsinki", region: "Uusimaa", country: "Finland", lat: 60.1699, lng: 24.9384, timezone: "Europe/Helsinki" },
    { id: "pl-warsaw", name: "Warsaw", region: "Masovia", country: "Poland", lat: 52.2297, lng: 21.0122, timezone: "Europe/Warsaw" },
    { id: "cz-prague", name: "Prague", region: "Prague", country: "Czechia", lat: 50.0755, lng: 14.4378, timezone: "Europe/Prague" },
    { id: "gr-athens", name: "Athens", region: "Attica", country: "Greece", lat: 37.9838, lng: 23.7275, timezone: "Europe/Athens" },
    { id: "tr-istanbul", name: "Istanbul", region: "Istanbul", country: "Turkey", lat: 41.0082, lng: 28.9784, timezone: "Europe/Istanbul" },
    { id: "ru-moscow", name: "Moscow", region: "Moscow", country: "Russia", lat: 55.7558, lng: 37.6173, timezone: "Europe/Moscow" },

    // --- Middle East & Africa ---
    { id: "ae-dubai", name: "Dubai", region: "Dubai", country: "United Arab Emirates", lat: 25.2048, lng: 55.2708, timezone: "Asia/Dubai" },
    { id: "ae-abudhabi", name: "Abu Dhabi", region: "Abu Dhabi", country: "United Arab Emirates", lat: 24.4539, lng: 54.3773, timezone: "Asia/Dubai" },
    { id: "qa-doha", name: "Doha", region: "Doha", country: "Qatar", lat: 25.2854, lng: 51.531, timezone: "Asia/Qatar" },
    { id: "sa-riyadh", name: "Riyadh", region: "Riyadh", country: "Saudi Arabia", lat: 24.7136, lng: 46.6753, timezone: "Asia/Riyadh" },
    { id: "om-muscat", name: "Muscat", region: "Muscat", country: "Oman", lat: 23.588, lng: 58.3829, timezone: "Asia/Muscat" },
    { id: "eg-cairo", name: "Cairo", region: "Cairo", country: "Egypt", lat: 30.0444, lng: 31.2357, timezone: "Africa/Cairo" },
    { id: "ke-nairobi", name: "Nairobi", region: "Nairobi", country: "Kenya", lat: -1.2921, lng: 36.8219, timezone: "Africa/Nairobi" },
    { id: "za-johannesburg", name: "Johannesburg", region: "Gauteng", country: "South Africa", lat: -26.2041, lng: 28.0473, timezone: "Africa/Johannesburg" },
    { id: "za-capetown", name: "Cape Town", region: "Western Cape", country: "South Africa", lat: -33.9249, lng: 18.4241, timezone: "Africa/Johannesburg" },
    { id: "ng-lagos", name: "Lagos", region: "Lagos", country: "Nigeria", lat: 6.5244, lng: 3.3792, timezone: "Africa/Lagos" },
    { id: "mu-portlouis", name: "Port Louis", region: "Port Louis", country: "Mauritius", lat: -20.1609, lng: 57.5012, timezone: "Indian/Mauritius" },

    // --- East & Southeast Asia ---
    { id: "sg-singapore", name: "Singapore", region: "Central", country: "Singapore", lat: 1.3521, lng: 103.8198, timezone: "Asia/Singapore" },
    { id: "my-kualalumpur", name: "Kuala Lumpur", region: "Federal Territory", country: "Malaysia", lat: 3.139, lng: 101.6869, timezone: "Asia/Kuala_Lumpur" },
    { id: "th-bangkok", name: "Bangkok", region: "Bangkok", country: "Thailand", lat: 13.7563, lng: 100.5018, timezone: "Asia/Bangkok" },
    { id: "id-jakarta", name: "Jakarta", region: "Jakarta", country: "Indonesia", lat: -6.2088, lng: 106.8456, timezone: "Asia/Jakarta" },
    { id: "id-bali", name: "Denpasar (Bali)", region: "Bali", country: "Indonesia", lat: -8.6705, lng: 115.2126, timezone: "Asia/Makassar" },
    { id: "ph-manila", name: "Manila", region: "Metro Manila", country: "Philippines", lat: 14.5995, lng: 120.9842, timezone: "Asia/Manila" },
    { id: "vn-hcmc", name: "Ho Chi Minh City", region: "South", country: "Vietnam", lat: 10.8231, lng: 106.6297, timezone: "Asia/Ho_Chi_Minh" },
    { id: "hk-hongkong", name: "Hong Kong", region: "Hong Kong", country: "China", lat: 22.3193, lng: 114.1694, timezone: "Asia/Hong_Kong" },
    { id: "cn-shanghai", name: "Shanghai", region: "Shanghai", country: "China", lat: 31.2304, lng: 121.4737, timezone: "Asia/Shanghai" },
    { id: "cn-beijing", name: "Beijing", region: "Beijing", country: "China", lat: 39.9042, lng: 116.4074, timezone: "Asia/Shanghai" },
    { id: "jp-tokyo", name: "Tokyo", region: "Kanto", country: "Japan", lat: 35.6762, lng: 139.6503, timezone: "Asia/Tokyo" },
    { id: "jp-osaka", name: "Osaka", region: "Kansai", country: "Japan", lat: 34.6937, lng: 135.5023, timezone: "Asia/Tokyo" },
    { id: "kr-seoul", name: "Seoul", region: "Seoul", country: "South Korea", lat: 37.5665, lng: 126.978, timezone: "Asia/Seoul" },
    { id: "tw-taipei", name: "Taipei", region: "Taipei", country: "Taiwan", lat: 25.033, lng: 121.5654, timezone: "Asia/Taipei" },

    // --- Oceania & South America ---
    { id: "au-sydney", name: "Sydney", region: "NSW", country: "Australia", lat: -33.8688, lng: 151.2093, timezone: "Australia/Sydney" },
    { id: "au-melbourne", name: "Melbourne", region: "VIC", country: "Australia", lat: -37.8136, lng: 144.9631, timezone: "Australia/Melbourne" },
    { id: "au-brisbane", name: "Brisbane", region: "QLD", country: "Australia", lat: -27.4705, lng: 153.026, timezone: "Australia/Brisbane" },
    { id: "au-perth", name: "Perth", region: "WA", country: "Australia", lat: -31.9505, lng: 115.8605, timezone: "Australia/Perth" },
    { id: "nz-auckland", name: "Auckland", region: "Auckland", country: "New Zealand", lat: -36.8509, lng: 174.7645, timezone: "Pacific/Auckland" },
    { id: "br-saopaulo", name: "São Paulo", region: "SP", country: "Brazil", lat: -23.5505, lng: -46.6333, timezone: "America/Sao_Paulo" },
    { id: "br-rio", name: "Rio de Janeiro", region: "RJ", country: "Brazil", lat: -22.9068, lng: -43.1729, timezone: "America/Sao_Paulo" },
    { id: "ar-buenosaires", name: "Buenos Aires", region: "Buenos Aires", country: "Argentina", lat: -34.6037, lng: -58.3816, timezone: "America/Argentina/Buenos_Aires" },
    { id: "co-bogota", name: "Bogotá", region: "Cundinamarca", country: "Colombia", lat: 4.711, lng: -74.0721, timezone: "America/Bogota" },
    { id: "cl-santiago", name: "Santiago", region: "RM", country: "Chile", lat: -33.4489, lng: -70.6693, timezone: "America/Santiago" },
];

export const COMMON_TIMEZONES = [
    "Asia/Kolkata",
    "Asia/Kathmandu",
    "Asia/Colombo",
    "Asia/Dhaka",
    "Asia/Karachi",
    "Asia/Dubai",
    "Asia/Singapore",
    "Asia/Bangkok",
    "Asia/Hong_Kong",
    "Asia/Shanghai",
    "Asia/Tokyo",
    "Asia/Seoul",
    "Europe/London",
    "Europe/Paris",
    "Europe/Berlin",
    "Europe/Zurich",
    "Europe/Amsterdam",
    "Europe/Rome",
    "Europe/Madrid",
    "Europe/Moscow",
    "America/New_York",
    "America/Chicago",
    "America/Denver",
    "America/Los_Angeles",
    "America/Toronto",
    "America/Vancouver",
    "America/Sao_Paulo",
    "Australia/Sydney",
    "Australia/Melbourne",
    "Pacific/Auckland",
    "UTC",
];

export function searchCities(query, limit = 8) {
    const q = query.trim().toLowerCase();
    if (!q) return CITIES.slice(0, limit);

    const scored = CITIES.map((city) => {
        const name = city.name.toLowerCase();
        const region = city.region.toLowerCase();
        const country = city.country.toLowerCase();
        let score = 0;

        if (name === q) score = 100;
        else if (name.startsWith(q)) score = 80;
        else if (name.includes(q)) score = 50;
        else if (region.startsWith(q)) score = 35;
        else if (country.startsWith(q)) score = 25;
        else if (region.includes(q) || country.includes(q)) score = 15;

        return { city, score };
    })
        .filter((entry) => entry.score > 0)
        .sort((a, b) => b.score - a.score || a.city.name.localeCompare(b.city.name));

    return scored.slice(0, limit).map((e) => e.city);
}
