import { useNavigate } from "react-router-dom";

function Home() {
  const navigate = useNavigate();

  const scrollToSection = (id: string) => {
    document.getElementById(id)?.scrollIntoView({
      behavior: "smooth",
    });
  };

  return (
    <div className="home-page">
      {/* ================= NAVBAR ================= */}

      <header className="home-navbar">
        <div className="home-logo">
          <div className="logo-icon">DG</div>
          <span>DriveGuard AI</span>
        </div>

        <nav>
          <button onClick={() => scrollToSection("home")}>
            Home
          </button>

          <button onClick={() => scrollToSection("about")}>
            About
          </button>

          <button onClick={() => scrollToSection("services")}>
            Services
          </button>

          <button onClick={() => scrollToSection("contact")}>
            Contact
          </button>
        </nav>
      </header>

      {/* ================= HOME ================= */}

      <main>
        <section className="hero-section" id="home">
          <div className="hero-text">
            <p className="hero-label">
              AI DRIVER SAFETY PLATFORM
            </p>

            <h1>DRIVEGUARD-AI</h1>

            <h1>
              Drive Smarter.
              <br /></h1>

            <p className="hero-description">
              Intelligent driver monitoring and transport
              safety management powered by AI.
            </p>

            <div className="hero-buttons">
              <button
                className="get-started-btn"
                onClick={() => navigate("/workspace")}
              >
                Get Started
              </button>

              <button
                className="learn-more-btn"
                onClick={() => scrollToSection("about")}
              >
                Learn More
              </button>
            </div>
          </div>

          <div className="hero-visual">
            <div className="glow-circle"></div>

            <div className="driver-card">
              <div className="driver-icon">🚗</div>

              <h3>Driver Safety</h3>

              <p>
                AI-powered drowsiness detection and real-time
                safety monitoring.
              </p>
            </div>
          </div>
        </section>

        {/* ================= FEATURES ================= */}

        <section className="home-features">
          <div className="feature">
            <span>◉</span>

            <div>
              <h3>Drowsiness Detection</h3>
              <p>
                Monitor driver alertness using AI.
              </p>
            </div>
          </div>

          <div className="feature">
            <span>♢</span>

            <div>
              <h3>Safety Monitoring</h3>
              <p>
                Track driver safety in real time.
              </p>
            </div>
          </div>

          <div className="feature">
            <span>⌖</span>

            <div>
              <h3>Emergency Alerts</h3>
              <p>
                Get alerts when immediate action is required.
              </p>
            </div>
          </div>
        </section>

        {/* ================= ABOUT ================= */}

        <section className="info-section" id="about">
          <p className="section-label">ABOUT DRIVEGUARD</p>

          <h2>Intelligent Safety for Every Journey</h2>

          <p>
            DriveGuard AI is an intelligent driver safety
            platform designed to monitor driver alertness,
            detect drowsiness and improve transport safety.
          </p>

          <p>
            Our system uses AI-powered monitoring to help
            drivers stay alert and helps transport
            administrators manage their fleet safely.
          </p>
        </section>

        {/* ================= SERVICES ================= */}

        <section className="info-section" id="services">
          <p className="section-label">OUR SERVICES</p>

          <h2>Smart Safety Services</h2>

          <div className="service-grid">
            <div className="service-card">
              <h3>🚗 Driver Monitoring</h3>
              <p>
                Monitor driver alertness and detect
                drowsiness using AI.
              </p>
            </div>

            <div className="service-card">
              <h3>⚠️ Emergency Alerts</h3>
              <p>
                Generate safety alerts when dangerous
                situations are detected.
              </p>
            </div>

            <div className="service-card">
              <h3>📍 Location Tracking</h3>
              <p>
                Help administrators monitor driver and
                vehicle locations.
              </p>
            </div>

            <div className="service-card">
              <h3>📊 Fleet Management</h3>
              <p>
                Manage drivers, vehicles and transport
                operations from one dashboard.
              </p>
            </div>
          </div>
        </section>

        {/* ================= CONTACT ================= */}

        <section className="info-section contact-section" id="contact">
          <p className="section-label">CONTACT US</p>

          <h2>Need Help?</h2>

          <p>
            Have questions about DriveGuard AI? Our platform
            is designed to make driver safety management
            simple and effective.
          </p>

          <div className="contact-box">
            <p>
              <strong>Email:</strong>{" "}
              support@driveguard.ai
            </p>

            <p>
              <strong>Phone:</strong>{" "}
              +91 98765 43210
            </p>

            <p>
              <strong>Location:</strong>{" "}
              Tamil Nadu, India
            </p>
          </div>
        </section>
      </main>

      {/* ================= FOOTER ================= */}

      <footer>
        DriveGuard AI • Intelligent Transport Safety System
      </footer>

      {/* ================= CSS ================= */}

      <style>{`
        * {
          box-sizing: border-box;
        }

        html {
          scroll-behavior: smooth;
        }

        .home-page {
          min-height: 100vh;
          background:
            radial-gradient(
              circle at 80% 45%,
              #142d59 0%,
              transparent 35%
            ),
            #030914;
          color: white;
          font-family: Arial, sans-serif;
        }

        /* NAVBAR */

        .home-navbar {
          position: sticky;
          top: 0;
          z-index: 100;
          height: 80px;

          display: flex;
          align-items: center;
          justify-content: space-between;

          padding: 0 7%;

          background: rgba(3, 9, 20, 0.95);
          border-bottom: 1px solid
            rgba(255, 255, 255, 0.08);
        }

        .home-logo {
          display: flex;
          align-items: center;
          gap: 12px;

          font-size: 20px;
          font-weight: 700;
        }

        .logo-icon {
          width: 42px;
          height: 42px;

          border-radius: 12px;

          background: linear-gradient(
            135deg,
            #238cff,
            #1670df
          );

          display: flex;
          align-items: center;
          justify-content: center;

          font-weight: bold;
        }

        .home-navbar nav {
          display: flex;
          gap: 30px;
        }

        .home-navbar nav button {
          background: none;
          border: none;

          color: #c8d2e5;

          font-size: 15px;
          cursor: pointer;
        }

        .home-navbar nav button:hover {
          color: #4da3ff;
        }

        /* HERO */

        .hero-section {
          max-width: 1200px;
          min-height: 620px;

          margin: auto;
          padding: 70px 6%;

          display: flex;
          align-items: center;
          justify-content: space-between;

          gap: 50px;
        }

        .hero-text {
          max-width: 600px;
        }

        .hero-label,
        .section-label {
          color: #4da3ff;

          font-size: 14px;
          font-weight: bold;

          letter-spacing: 3px;
        }

        .hero-text h1 {
          font-size: 64px;
          line-height: 1.05;

          margin: 20px 0;
        }

        .hero-description {
          color: #9aa9c2;

          font-size: 19px;
          line-height: 1.7;

          max-width: 520px;
        }

        .hero-buttons {
          display: flex;
          gap: 15px;

          margin-top: 35px;
        }

        .hero-buttons button {
          padding: 15px 28px;

          border-radius: 10px;

          font-size: 16px;
          cursor: pointer;
        }

        .get-started-btn {
          background: #1976ed;
          color: white;

          border: none;
        }

        .get-started-btn:hover {
          background: #2588ff;
        }

        .learn-more-btn {
          background: #121d30;
          color: #dce6f5;

          border: 1px solid #263750;
        }

        .learn-more-btn:hover {
          background: #1b2a42;
        }

        /* HERO CARD */

        .hero-visual {
          width: 430px;
          height: 400px;

          position: relative;

          display: flex;
          align-items: center;
          justify-content: center;
        }

        .glow-circle {
          position: absolute;

          width: 390px;
          height: 390px;

          border-radius: 50%;

          background: radial-gradient(
            circle,
            rgba(30, 130, 255, 0.55),
            rgba(30, 80, 180, 0.08),
            transparent 70%
          );
        }

        .driver-card {
          position: relative;

          width: 280px;

          padding: 35px;

          border-radius: 25px;

          background: rgba(16, 30, 54, 0.9);

          border: 1px solid #24416c;

          text-align: center;

          box-shadow:
            0 25px 70px rgba(0, 0, 0, 0.45);
        }

        .driver-icon {
          font-size: 60px;
        }

        .driver-card h3 {
          font-size: 23px;
        }

        .driver-card p {
          color: #91a1ba;
          line-height: 1.6;
        }

        /* FEATURES */

        .home-features {
          max-width: 1200px;

          margin: 0 auto;

          padding: 20px 6% 80px;

          display: grid;

          grid-template-columns:
            repeat(3, 1fr);

          gap: 20px;
        }

        .feature {
          display: flex;

          gap: 15px;

          padding: 22px;

          background:
            rgba(13, 26, 47, 0.8);

          border: 1px solid #1c2d49;

          border-radius: 15px;
        }

        .feature > span {
          color: #4da3ff;
          font-size: 25px;
        }

        .feature h3 {
          margin: 0 0 8px;
        }

        .feature p {
          margin: 0;

          color: #8192ad;

          font-size: 13px;
        }

        /* ABOUT / SERVICES / CONTACT */

        .info-section {
          max-width: 1100px;

          margin: 0 auto;

          padding: 100px 6%;

          min-height: 450px;

          scroll-margin-top: 80px;
        }

        .info-section h2 {
          font-size: 42px;

          margin: 15px 0 25px;
        }

        .info-section > p:not(.section-label) {
          color: #9aa9c2;

          font-size: 17px;

          line-height: 1.8;

          max-width: 800px;
        }

        /* SERVICES */

        .service-grid {
          display: grid;

          grid-template-columns:
            repeat(2, 1fr);

          gap: 20px;

          margin-top: 35px;
        }

        .service-card {
          padding: 25px;

          background:
            rgba(13, 26, 47, 0.8);

          border: 1px solid #1c2d49;

          border-radius: 15px;
        }

        .service-card h3 {
          margin-top: 0;

          font-size: 19px;
        }

        .service-card p {
          color: #8192ad;

          line-height: 1.6;
        }

        /* CONTACT */

        .contact-box {
          margin-top: 30px;

          padding: 25px;

          max-width: 500px;

          background:
            rgba(13, 26, 47, 0.8);

          border: 1px solid #1c2d49;

          border-radius: 15px;
        }

        .contact-box p {
          color: #a8b6cb;

          margin: 12px 0;
        }

        .contact-box strong {
          color: white;
        }

        /* FOOTER */

        footer {
          text-align: center;

          color: #52627b;

          padding: 40px;

          border-top: 1px solid
            rgba(255,255,255,0.06);
        }

        /* MOBILE */

        @media (max-width: 800px) {
          .home-navbar nav {
            display: none;
          }

          .hero-section {
            flex-direction: column;
            text-align: center;
          }

          .hero-text h1 {
            font-size: 45px;
          }

          .hero-buttons {
            justify-content: center;
          }

          .hero-visual {
            width: 100%;
          }

          .home-features {
            grid-template-columns: 1fr;
          }

          .service-grid {
            grid-template-columns: 1fr;
          }
        }
      `}</style>
    </div>
  );
}

export default Home;