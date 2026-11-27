<div align="center">

# Hey, I'm Uzel Escobido 👋

[![Portfolio](https://img.shields.io/badge/Portfolio-portfolio.l--ala.studio-10b981?style=for-the-badge&logo=googlechrome&logoColor=white)](https://portfolio.l-ala.studio)
[![Email](https://img.shields.io/badge/Direct_Mail-uEscobido@l--ala.studio-06b6d4?style=for-the-badge&logo=gmail&logoColor=white)](mailto:uEscobido@l-ala.studio)
[![GitHub](https://img.shields.io/badge/GitHub-drakwonderland-181717?style=for-the-badge&logo=github&logoColor=white)](https://github.com/drakwonderland)

<p align="center">
  <b>Computer Science Undergraduate • Systems & Hardware Prototypes • Automotive Enthusiast</b><br>
  Tinkerer and builder focused on low-level microcontroller code, raw dynamic web tools, wrenching on engines, and pushing machines to their mechanical limits.
</p>

---

</div>

<!-- REPO-GALAXY:START -->
<p align="center">
  <a href="https://github.com/drakwonderland?tab=repositories">
    <img src="./assets/repo-galaxy.svg" alt="Repo Galaxy for @drakwonderland" width="100%" />
  </a>
</p>

<p align="center">
  <strong>10</strong> public repositories, <strong>1</strong> stars, <strong>148</strong> contributions in the last year, a longest streak of <strong>3</strong> days and <strong>2</strong> followers.
</p>
<!-- REPO-GALAXY:END -->

### ✨ Brightest stars

<!-- BRIGHTEST-STARS:START -->
<p align="center">
  <a href="https://github.com/drakwonderland?tab=repositories">
    <img src="./assets/projects-header.svg" alt="PROJECTS.LIST" width="100%" />
  </a>
</p>

<p align="center">
  <a href="https://github.com/drakwonderland/ccs20project"><img src="./assets/project-0.svg" alt="ccs20project (Java, 1 stars)" width="49%" /></a>
  <a href="https://github.com/drakwonderland/TeamOhmMyGrid"><img src="./assets/project-1.svg" alt="TeamOhmMyGrid (TypeScript, 0 stars)" width="49%" /></a>
</p>

<p align="center">
  <a href="https://github.com/drakwonderland/Nvidium"><img src="./assets/project-2.svg" alt="Nvidium (JavaScript, 0 stars)" width="49%" /></a>
  <a href="https://github.com/drakwonderland/ccs10TempProject"><img src="./assets/project-3.svg" alt="ccs10TempProject (CSS, 0 stars)" width="49%" /></a>
</p>
<!-- BRIGHTEST-STARS:END -->

---

### 🛠️ Tech Stack & Tooling

<div align="left">

**Languages & Web**  
![C](https://img.shields.io/badge/C-00599C?style=flat-square&logo=c&logoColor=white)
![C++](https://img.shields.io/badge/C++-00599C?style=flat-square&logo=c%2B%2B&logoColor=white)
![Java](https://img.shields.io/badge/Java-ED8B00?style=flat-square&logo=openjdk&logoColor=white)
![PHP](https://img.shields.io/badge/PHP-777BB4?style=flat-square&logo=php&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=flat-square&logo=javascript&logoColor=black)
![Python](https://img.shields.io/badge/Python-3776AB?style=flat-square&logo=python&logoColor=white)
![SQL](https://img.shields.io/badge/SQL-CC292B?style=flat-square&logo=microsoftsqlserver&logoColor=white)
![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=flat-square&logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-1572B6?style=flat-square&logo=css3&logoColor=white)

**Development & Systems**  
![Linux](https://img.shields.io/badge/Linux_CLI-FCC624?style=flat-square&logo=linux&logoColor=black)
![Git](https://img.shields.io/badge/Git-F05032?style=flat-square&logo=git&logoColor=white)
![GitHub](https://img.shields.io/badge/GitHub-181717?style=flat-square&logo=github&logoColor=white)
![VS Code](https://img.shields.io/badge/VS_Code-007ACC?style=flat-square&logo=visual-studio-code&logoColor=white)

**Hardware & Prototyping**  
![Arduino](https://img.shields.io/badge/Arduino_Uno-00979D?style=flat-square&logo=arduino&logoColor=white)
![Sensors](https://img.shields.io/badge/Sensors-MLX90614_|_HC--SR04_|_MQ--Series-4B5563?style=flat-square)
![3D Printing](https://img.shields.io/badge/Additive_Manufacturing-FDM_PLA_Prototyping-orange?style=flat-square)

</div>

---

### 🚨 Featured Engineering: AlertShield

> **Best Capstone Award (Science & Technology)** — Don Bosco Academy Bacolor, 2026.  
> An offline, low-cost early warning hardware device engineered to monitor flood levels, fire hazards, and toxic/combustible gas leaks without relying on internet connectivity or cloud servers[cite: 1].

| Metric | Measured Value | Standard / Comparison |
| :--- | :--- | :--- |
| **Alarm Success Rate** | `100%` synchronous alert rate across 90 trials[cite: 1] | Zero fail-to-trigger incidents[cite: 1] |
| **Gas Detection Speed** | `1.01 s` mean response time[cite: 1] | **0.135s faster** than commercial detectors ($p=0.036$)[cite: 1] |
| **Thermal Accuracy** | `0.100°C` Mean Absolute Error[cite: 1] | Statistical parity with industrial thermometers ($p=0.343$)[cite: 1] |
| **Infrastructure** | `100% Offline` bare-metal C++ on Arduino Uno[cite: 1] | Eliminates cloud downtime during power/network grid failure[cite: 1] |

<details>
<summary><b>🔍 Expand AlertShield Sensor Array & Technical Breakdown</b></summary>
<br>

* **Flood Ingress Sensor:** HC-SR04 ultrasonic distance sensor measuring acoustic time-of-flight against a buoyant celluloid float inside an isolated 2-inch vertical PVC conduit.
* **Thermal Fire Sentinel:** MLX90614 non-contact infrared thermopile sensor calibrated to NFPA 72 residential criteria (>57°C) to prevent false positives under tropical heat.
* **Combustible & Gas Array:** MQ-2 and MQ-7 metal-oxide semiconductor sensors tracking LPG, methane, and CO down to 10% Lower Explosive Limit (NFPA 715 compliance).
* **Chassis & Signaling:** Custom parametric CAD-modeled enclosure fabricated using FDM 3D printing (PLA), fitted with a 16x2 I2C LCD, piezoceramic buzzer, and status LED matrix.

👉 **[Read the Full AlertShield Case Study](https://portfolio.l-ala.studio/alertshield.html)**[cite: 1]

</details>

---

### ⚡ Technical Experience

* 🛠️ **Hardware Prototyping & Embedded C/C++:** Translating physical sensor metrics into responsive, offline safety systems with zero external dependencies.
* ☕ **Object-Oriented Programming (Java):** Actively diving into OOP fundamentals, structured software architecture.
* 🌐 **Web Applications:** Building lightweight dynamic web interfaces and backends using pure **PHP**, **JavaScript**, semantic **HTML5**, and standard **CSS3**.
* 🖥️ **Systems & Rig Assembly:** Custom PC building, hardware bench testing, component thermal analysis.

---

### 🏎️ Beyond the Terminal: Speed, Mechanics & Sport

When I'm not writing code or wiring up microcontrollers, I'm out modifying physical systems or competing:

* 🔧 **Automotive Wrenching & Modification:** Obsessed with mechanical systems and hands-on car maintenance. I love tearing down components, modifying parts, diagnosing engines, and understanding exactly how mechanical and ECU systems extract power.
* 🏁 **High-Speed Driving:** I really like performance driving. Going fast and pushing that poor engine to its limits (clocked up to **230 km/h**).
* ⛳ **Competitive Golf:** Dedicated golfer with a focus on discipline and shot mechanics. *say bye bye to your money on golf*
  * **Lowest Round:** `74`
  * **Longest Drive:** `320 yards` **holy future Tiger Woods**
* 🧭 **Modifier Mind af:** Whether it's an engine bay, a circuit board, or software, I don't leave things stock. I take things apart to figure out how they work, how to optimize them, and how far they can go. My brain refuses to leave anything **STOCK**.

<details>
<summary>❤️ <b>Critical part!!!</b></summary>
<br>

> *The absolute best thing in my life is my girlfriend, Ashley Rhainne!. Code can throw Runtime faults, projects can overheat, and golf scores can fluctuate, but she's the one constant that keeps everything running smooth. She has my whole heart. *

</details>

---

<div align="center">
  <sub>Built with clean Markdown and bare SVGs • Hosted on <a href="https://portfolio.l-ala.studio">portfolio.l-ala.studio</a></sub>
</div>
