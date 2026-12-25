import { useState } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { ScrollReveal } from '@/components/ScrollReveal';
import { MapPin, X, Star, Compass, Clock, Camera } from 'lucide-react';
import { MouseTilt } from '@/components/MouseTilt';

// Fallback image for destinations without images
const FALLBACK_IMAGE = 'https://images.unsplash.com/photo-1586526399033-e5c1e0c5a7c4?w=800&q=80';

const destinations = [
  {
    name: 'Sigiriya',
    tagline: 'Ancient Rock Fortress',
    image: '/images/sigiriya.jpg',
    description: 'Rise 200 metres above the jungle to explore the legendary "Lion Rock" — a 5th-century fortress and UNESCO World Heritage Site. Marvel at the ancient frescoes, the Mirror Wall, and the breathtaking panoramic views from the summit. Sigiriya is one of Sri Lanka\'s most iconic landmarks and a must-visit for any traveller.',
    highlights: ['UNESCO World Heritage Site', 'Ancient Frescoes', 'Panoramic Summit Views'],
    bestTime: 'Early morning to avoid crowds',
    duration: '3-4 hours',
  },
  {
    name: 'Kandy',
    tagline: 'Cultural Capital',
    image: '/images/kandy.jpg',
    description: 'The cultural heart of Sri Lanka, Kandy is home to the sacred Temple of the Tooth Relic — one of the most revered Buddhist sites in the world. Nestled around a scenic lake and surrounded by lush hills, this charming city offers rich history, vibrant markets, and the spectacular Esala Perahera festival.',
    highlights: ['Temple of the Tooth', 'Royal Botanical Gardens', 'Lake Kandy'],
    bestTime: 'July-August for Perahera festival',
    duration: '2-3 days',
  },
  {
    name: 'Ella',
    tagline: 'Tea Country Paradise',
    image: '/images/ella.jpg',
    description: 'A sleepy hilltop village surrounded by rolling tea plantations, misty valleys, and stunning waterfalls. Walk across the famous Nine Arches Bridge, hike to Little Adam\'s Peak for sunrise, and sip world-class Ceylon tea while soaking in the cool mountain air. Ella is the highlight of Sri Lanka\'s hill country.',
    highlights: ['Nine Arches Bridge', 'Little Adam\'s Peak', 'Tea Plantation Tours'],
    bestTime: 'Year-round, coolest from Dec-Feb',
    duration: '2-3 days',
  },
  {
    name: 'Galle',
    tagline: 'Historic Fort City',
    image: '/images/galle.jpg',
    description: 'Step back in time inside the walls of Galle Fort — a beautifully preserved Dutch colonial fortress on the southern coast. Wander cobblestone streets lined with boutique shops, art galleries, and cafes. Watch the sunset from the ancient ramparts as the Indian Ocean crashes against the walls below.',
    highlights: ['Dutch Colonial Fort', 'Boutique Shopping', 'Sunset from Ramparts'],
    bestTime: 'November-April for best weather',
    duration: '1-2 days',
  },
  {
    name: 'Yala',
    tagline: 'Wildlife Safari',
    image: '/images/yala.jpg',
    description: 'Sri Lanka\'s most visited national park and home to one of the highest densities of leopards in the world. Embark on an thrilling safari through diverse landscapes — from dense jungle to open grasslands and pristine coastline. Spot elephants, crocodiles, peacocks, and dozens of other species in their natural habitat.',
    highlights: ['Leopard Spotting', 'Elephant Herds', 'Diverse Wildlife'],
    bestTime: 'February-July (dry season)',
    duration: 'Full day safari',
  },
  {
    name: 'Mirissa',
    tagline: 'Whale Watching Beach',
    image: '/images/mirissa.jpg',
    description: 'A tropical paradise on the south coast famous for its stunning beach, vibrant nightlife, and world-class whale watching. Between November and April, witness majestic blue whales and playful dolphins in the warm Indian Ocean waters. End your day with a sunset cocktail at one of the beachside bars.',
    highlights: ['Blue Whale Watching', 'Pristine Beach', 'Coconut Tree Hill'],
    bestTime: 'November-April for whale season',
    duration: '2-3 days',
  },
  {
    name: 'Nuwara Eliya',
    tagline: 'Little England of Sri Lanka',
    image: '/images/nuwara-eliya.jpg',
    description: 'A misty hill station reminiscent of the English countryside, Nuwara Eliya sits at 1,868 metres surrounded by rolling tea plantations, cool springs, and flower gardens. Visit the Hakgala Botanical Gardens, take a scenic train ride through the highlands, and enjoy the serene atmosphere of Sri Lanka\'s coolest region.',
    highlights: ['Tea Plantations', 'Hakgala Botanical Gardens', 'Scenic Train Ride'],
    bestTime: 'March-May for pleasant weather',
    duration: '2-3 days',
  },
  {
    name: 'Anuradhapura',
    tagline: 'Ancient Sacred City',
    image: 'https://picsum.photos/seed/anuradhapura/800/600',
    description: 'The first capital of Sri Lanka and one of the holiest cities in Buddhism. Explore massive stupas like Ruwanwelisaya and Jetavanaramaya, sacred Bodhi trees, and stunning ancient ruins that date back over 2,000 years. A UNESCO World Heritage Site that offers a profound glimpse into Sri Lanka\'s glorious past.',
    highlights: ['UNESCO World Heritage Site', 'Sacred Bodhi Tree', 'Ancient Stupas'],
    bestTime: 'October-March for comfortable weather',
    duration: '1-2 days',
  },
  {
    name: "Adam's Peak",
    tagline: 'Sacred Mountain Pilgrimage',
    image: 'https://picsum.photos/seed/adamspeak/800/600',
    description: 'A sacred mountain at 2,243 metres with a mysterious footprint-shaped impression at its summit, revered by Buddhists, Hindus, Muslims, and Christians alike. The pre-dawn hike through misty forests is rewarded with an unforgettable sunrise above the clouds. The pilgrimage season from December to May draws thousands of spiritual seekers.',
    highlights: ['Sunrise Above the Clouds', 'Sacred Footprint', 'Pilgrimage Trail'],
    bestTime: 'December-May for climbing season',
    duration: 'Overnight climb',
  },
  {
    name: 'Dambulla',
    tagline: 'Golden Temple Cave Complex',
    image: 'https://picsum.photos/seed/dambulla/800/600',
    description: 'Home to the largest cave temple complex in Sri Lanka, Dambulla features five stunning caves filled with over 150 Buddha statues and intricate murals dating back to the 1st century BC. Located near Sigiriya, this UNESCO World Heritage Site offers a mesmerising journey through centuries of Buddhist art and devotion.',
    highlights: ['UNESCO World Heritage Site', '150+ Buddha Statues', 'Ancient Murals'],
    bestTime: 'Year-round',
    duration: '2-3 hours',
  },
  {
    name: 'Trincomalee',
    tagline: 'East Coast Pearl',
    image: 'https://picsum.photos/seed/trincomalee/800/600',
    description: 'A natural harbour city on the east coast with pristine beaches, crystal-clear waters, and significant historical sites. Visit the famous Koneswaram Temple perched on a cliff, relax on the white sands of Nilaveli Beach, and snorkel at Pigeon Island — one of the best marine sanctuaries in Sri Lanka.',
    highlights: ['Koneswaram Temple', 'Nilaveli Beach', 'Pigeon Island Snorkelling'],
    bestTime: 'April-September for east coast season',
    duration: '2-3 days',
  },
  {
    name: 'Pinnawala',
    tagline: 'Elephant Orphanage',
    image: 'https://picsum.photos/seed/pinnawala/800/600',
    description: 'The world\'s largest home for orphaned and injured elephants, Pinnawala cares for over 80 elephants in a natural riverine setting. Watch these gentle giants during their daily river bath, feed baby elephants with milk bottles, and learn about elephant conservation efforts. An unforgettable experience for all ages.',
    highlights: ['Elephant River Bath', 'Baby Elephant Feeding', 'Conservation Centre'],
    bestTime: 'Year-round, best mornings',
    duration: 'Half day',
  },
  {
    name: 'Arugam Bay',
    tagline: 'Surfer\'s Paradise',
    image: 'https://picsum.photos/seed/arugambay/800/600',
    description: 'One of the top surf destinations in the world, this laid-back beach town on the east coast offers consistent waves, a bohemian vibe, and stunning natural beauty. Whether you\'re a pro surfer or a beginner, Arugam Bay\'s warm waters and welcoming surf community make it a must-visit. Explore nearby lagoons and national parks too.',
    highlights: ['World-Class Surfing', 'Beach Vibe', 'Lagoon Excursions'],
    bestTime: 'April-October for surf season',
    duration: '3-5 days',
  },
];

export function DestinationsSection() {
  const [selectedDest, setSelectedDest] = useState<typeof destinations[0] | null>(null);

  return (
    <section id="destinations" className="py-16 lg:py-24 bg-transparent relative overflow-hidden">
      <div className="max-w-6xl mx-auto px-4">
        <ScrollReveal>
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-12"
        >
          <h2 className="font-heading text-3xl lg:text-4xl font-bold text-white mb-4 drop-shadow-lg">Explore Sri Lanka</h2>
          <p className="text-white/70 text-sm drop-shadow-md">Click any destination to learn more</p>
          <div className="w-16 h-1 bg-accent mx-auto rounded-full mt-3" />
        </motion.div>

        <div className="flex gap-4 overflow-x-auto pb-4 snap-x snap-mandatory scrollbar-hide">
          {destinations.map((dest, i) => (
            <motion.div
              key={dest.name}
              initial={{ opacity: 0, x: 20 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.1 }}
              className="flex-shrink-0 w-72 snap-start"
            >
              <MouseTilt maxTilt={10} hoverScale={1.03} className="h-80">
                <div
                  onClick={() => setSelectedDest(dest)}
                  className="relative shadow-soft group cursor-pointer h-80 rounded-2xl overflow-hidden"
                >
                  <img
                    src={dest.image}
                    alt={dest.name}
                    className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700 ease-out"
                    onError={(e) => {
                      const target = e.target as HTMLImageElement;
                      target.onerror = null; // Prevent infinite loop
                      target.src = FALLBACK_IMAGE;
                    }}
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />
                  <div className="absolute bottom-0 left-0 right-0 p-5">
                    <div className="flex items-center gap-1.5 text-white/80 text-xs mb-1">
                      <MapPin className="w-3.5 h-3.5" />
                      <span>Sri Lanka</span>
                    </div>
                    <h3 className="font-heading font-bold text-xl text-white">{dest.name}</h3>
                    <p className="text-white/80 text-sm">{dest.tagline}</p>
                  </div>
                  {/* Click hint */}
                  <div className="absolute top-3 right-3 bg-white/20 backdrop-blur-sm rounded-full p-1.5 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                    <Compass className="w-4 h-4 text-white" />
                  </div>
                </div>
              </MouseTilt>
            </motion.div>
          ))}
        </div>
        </ScrollReveal>
      </div>

      {/* Description Modal — rendered via Portal to escape Scroll3DSection's CSS transform */}
      {createPortal(
        <AnimatePresence>
          {selectedDest && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-[100] flex items-center justify-center p-4"
              onClick={() => setSelectedDest(null)}
            >
              {/* Backdrop */}
              <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" />

              {/* Modal */}
              <motion.div
                initial={{ opacity: 0, scale: 0.9, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.9, y: 20 }}
                transition={{ type: 'spring', damping: 25, stiffness: 300 }}
                onClick={(e) => e.stopPropagation()}
                className="relative bg-white/95 backdrop-blur-xl rounded-3xl shadow-2xl max-w-lg w-full overflow-hidden"
              >
                {/* Close button */}
                <button
                  onClick={() => setSelectedDest(null)}
                  className="absolute top-4 right-4 z-10 bg-black/40 backdrop-blur-sm text-white rounded-full p-2 hover:bg-black/60 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>

                {/* Image */}
                <div className="relative h-56 overflow-hidden">
                  <img
                    src={selectedDest.image}
                    alt={selectedDest.name}
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      const target = e.target as HTMLImageElement;
                      target.onerror = null;
                      target.src = FALLBACK_IMAGE;
                    }}
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent" />
                  <div className="absolute bottom-4 left-5">
                    <div className="flex items-center gap-1.5 text-white/80 text-xs mb-1">
                      <MapPin className="w-3.5 h-3.5" />
                      <span>Sri Lanka</span>
                    </div>
                    <h3 className="font-heading font-bold text-2xl text-white">{selectedDest.name}</h3>
                    <p className="text-white/80 text-sm">{selectedDest.tagline}</p>
                  </div>
                </div>

                {/* Content */}
                <div className="p-6">
                  <p className="text-neutral-700 text-sm leading-relaxed mb-5">
                    {selectedDest.description}
                  </p>

                  {/* Highlights */}
                  <div className="mb-5">
                    <div className="flex items-center gap-2 mb-2">
                      <Star className="w-4 h-4 text-accent" />
                      <span className="text-xs font-semibold text-neutral-500 uppercase tracking-wider">Highlights</span>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {selectedDest.highlights.map((h) => (
                        <span key={h} className="bg-primary/10 text-primary text-xs font-medium px-3 py-1.5 rounded-full">
                          {h}
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Info row */}
                  <div className="flex gap-4 pt-4 border-t border-neutral-100">
                    <div className="flex items-center gap-2">
                      <Clock className="w-4 h-4 text-neutral-400" />
                      <div>
                        <p className="text-[10px] text-neutral-400 uppercase tracking-wider">Duration</p>
                        <p className="text-xs font-semibold text-neutral-700">{selectedDest.duration}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Camera className="w-4 h-4 text-neutral-400" />
                      <div>
                        <p className="text-[10px] text-neutral-400 uppercase tracking-wider">Best Time</p>
                        <p className="text-xs font-semibold text-neutral-700">{selectedDest.bestTime}</p>
                      </div>
                    </div>
                  </div>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>,
        document.body
      )}
    </section>
  );
}
