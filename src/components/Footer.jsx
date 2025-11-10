import { MapPin, Phone, Mail, Clock } from "lucide-react";

export function Footer() {
  return (
    <footer className="bg-[#83C3BE] text-white mt-12">
      <div className="container mx-auto px-6 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          {/* Brand */}
          <div>
            <h3 className="text-2xl mb-4 font-semibold">CineRevive</h3>
            <p className="text-white/80 mb-4">
              Bringing back the magic of nostalgic favorites and the best-rated movies to the big screen.
            </p>
          </div>

          {/* Quick Links */}
          <div>
            <h4 className="mb-4 font-medium">Quick Links</h4>
            <ul className="space-y-2">
              <li>
                <a href="#" className="text-white/80 hover:text-white transition-colors">
                  Movies
                </a>
              </li>
              <li>
                <a href="#" className="text-white/80 hover:text-white transition-colors">
                  Showtimes
                </a>
              </li>
              <li>
                <a href="#" className="text-white/80 hover:text-white transition-colors">
                  Theaters
                </a>
              </li>
            </ul>
          </div>

          {/* Contact Info */}
          <div>
            <h4 className="mb-4 font-medium">Contact Info</h4>
            <div className="space-y-3">
              <div className="flex items-center space-x-2">
                <MapPin className="h-4 w-4 text-white/80" />
                <span className="text-white/80">50 Nanyang Ave, Singapore 639798</span>
              </div>
              <div className="flex items-center space-x-2">
                <Phone className="h-4 w-4 text-white/80" />
                <span className="text-white/80">+65 6791 1744</span>
              </div>
              <div className="flex items-center space-x-2">
                <Mail className="h-4 w-4 text-white/80" />
                <span className="text-white/80">CineRevive4727@gmail.com</span>
              </div>
            </div>
          </div>

          {/* Hours */}
          <div>
            <h4 className="mb-4 font-medium">Hours</h4>
            <div className="space-y-2">
              <div className="flex items-start space-x-2">
                <Clock className="h-4 w-4 text-white/80 mt-1" />
                <div className="text-white/80">
                  <div> Mon-Sun: 12pm - 10pm</div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="border-t border-white/20 mt-8 pt-8 text-center">
          <p className="text-white/70">© 2025 CineRevive. All rights reserved.</p>
        </div>
      </div>
    </footer>
  );
}
