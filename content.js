// Single source of truth for site content. Every design reads from window.SITE.
// Edit text here once and it updates in whichever design you deploy.
window.SITE = {
  name: 'Jebadiah Parillo',
  firstName: 'Jebadiah',
  lastName: 'Parillo',
  title: 'Controls Automation Engineer',
  location: 'Central New York',
  email: 'jebadiahparillo@gmail.com',
  linkedin: 'https://www.linkedin.com/in/jebadiah-parillo',
  github: 'https://github.com/JebadiahParillo',
  resumeUrl: 'resume.pdf',
  tagline: 'PLC logic, embedded backends, and operator software for industrial machines.',
  summary:
    'Controls automation engineer at Wenger / JRC. I program Siemens PLCs in TIA Portal, build Qt C++/QML control apps and Python edge backends, and take systems from the schematic to field handover.',
  // Keywords recruiters search for. Shown near the top of every design.
  focus: ['Siemens TIA Portal PLCs', 'Qt C++ / QML control apps', 'Python on embedded Linux', 'UL 508A panel design'],
  skills: [
    { id: 'plc', label: 'PLC & automation', items: ['Siemens TIA Portal', 'SCL', 'Ladder Logic', 'CLICK PLC', 'KEB F6', 'SEW MOVI-B/C', 'Industrial Fieldbus', '24V Industrial I/O'] },
    { id: 'sw', label: 'Software', items: ['C++', 'Qt', 'QML', 'Python', '.NET', 'WPF', 'Java', 'SQL', 'React'] },
    { id: 'hw', label: 'Hardware & embedded', items: ['AC Induction Motor Control', 'Reversing Contactors', 'Microcontrollers', 'Industrial Sensors', 'Raspberry Pi'] },
    { id: 'design', label: 'Electrical design', items: ['AutoCAD Electrical', 'UL 508A', 'NFPA 70', 'SolidWorks', 'ESTA', 'ADA Compliance'] },
    { id: 'ops', label: 'Systems & deployment', items: ['Linux (Ubuntu/WSL)', 'Bash', 'PowerShell', 'Git', 'Docker', 'AWS EC2', 'Inno Setup'] },
  ],
  experience: [
    {
      company: 'Wenger / JRC', role: 'Controls Automation Engineer', start: 'May 2024', end: 'Present', current: true,
      points: [
        ['PLC automation', 'Programmed Siemens PLC projects in TIA Portal for industrial cabinets, engineering SCL and ladder-based load learning and sensing algorithms.'],
        ['Software & edge', 'Developed features for Qt C++/QML control apps, engineered Python backends for Ubuntu/Raspberry Pi, and maintained .NET WPF applications.'],
        ['Workflow automation', 'Created Bash and PowerShell scripts to automate HMI configurations and enforce kiosk mode on control system workstations.'],
        ['Commissioning', 'Led shop floor hardware/software integration and provided advanced escalation support for field engineers.'],
        ['Documentation', 'Integrated cross-functional processes and authored technical manuals to streamline engineer onboarding.'],
      ],
    },
    {
      company: 'Wenger / JRC', role: 'Controls Engineer', start: 'May 2023', end: 'May 2024',
      points: [
        ['Project lifecycle', 'Managed full-lifecycle control system projects from concept through final field handover.'],
        ['Drives & PLCs', 'Configured and troubleshot KEB F6, SEW MOVI-B/C, and Siemens/CLICK PLCs with industrial fieldbus.'],
        ['CAD design', 'Drafted electrical schematics in AutoCAD Electrical, standardized libraries, and ensured UL 508A and NFPA 70 compliance.'],
        ['Field debugging', 'Diagnosed safety systems, limit switches, and load cells; performed on-site deployment of PLC systems.'],
        ['Training', 'Conducted end-user training on complex systems and collaborated on R&D for next-gen products.'],
      ],
    },
    {
      company: 'IBM', role: 'Hardware Technical Support Intern', start: 'Jan 2023', end: 'May 2023',
      points: [
        ['Diagnostics', 'Developed Python scripts to analyze call metrics and enhanced the zGuard logging utility to automate mainframe diagnostic reporting.'],
        ['Production support', 'Managed remote server software deployments via Linux CLI/Git and performed live component upgrades on mainframes to prevent assembly line downtime.'],
      ],
    },
    {
      company: 'Astronomic Studios', role: 'Full Stack Software Engineering Intern', start: 'Nov 2021', end: 'May 2022',
      points: [
        ['Full stack', 'Architected a React and Bootstrap client portal backed by a RESTful MVC API and MySQL database.'],
        ['Cloud & DevOps', 'Standardized deployment environments using Docker and hosted application services on AWS EC2.'],
      ],
    },
  ],
  education: {
    school: 'University at Albany',
    degree: 'B.S. Electrical & Computer Engineering',
    detail: 'Concentration in Electronics · Minor in Mathematics',
  },
  // The featured projects shown at the top of the projects section, in this order,
  // as large cards in place of their tiles. `project`
  // must match a project's `name` below; its repo, demo link and tags come from there.
  // `sourceLink: false` leaves out the "source on github" button, for closed-source projects.
  featured: [{
    project: 'Smart Home Planner',
    headline: 'Plan a smart home room by room, and get a shopping list that works together.',
    pitch:
      'Pick your rooms, what you want each one to do, and the app you use: Apple Home, Google Home, Alexa, SmartThings or Home Assistant. The planner matches devices and hubs, flags anything that needs wiring or may need a licensed electrician, and shows every device on a floor plan of your home. Prices are examples for now.',
    points: [
      ['Start from a sample', 'Four guided steps, or open one of four sample homes and change what you like. No account, and your plan saves on your device.'],
      ['Compatibility engine', 'A tested TypeScript engine matches every device to your app and hubs by wireless standard, and compares fewer hubs with the lowest price.'],
      ['Floor plan view', 'Drag devices around your rooms and see camera views, motion zones and hub links at a glance.'],
      ['Buy and set up', 'Split the list into now and later, follow setup steps for each device, and print, share or export the plan. In English and Spanish.'],
    ],
    images: [
      { src: 'img/smart-home-planner-home.jpg', alt: 'Smart Home Planner start page: the words Plan a smart home where everything works together, beside a small floor plan with device labels floating around it' },
      { src: 'img/smart-home-planner-floorplan.jpg', alt: 'Smart Home Planner floor plan of an example home, with lights, plugs, sensors, cameras and hubs placed in three rooms' },
    ],
  }, {
    project: 'OpenPedal',
    headline: 'A wireless foot pedal you build yourself, for push-to-talk, shortcuts and media keys.',
    pitch:
      'A metal footswitch, a small Nordic nRF52840 board and a 3D-printed holder become a Bluetooth keyboard for your foot. The pedal does its own typing, so your bindings live on the pedal, and a Windows tray app sets it up and switches profiles to match the program in front. The firmware, the app and the printed parts are all open source.',
    points: [
      ['Four gestures', 'Tap, long press, double press and triple press can each send a shortcut, a sequence or a media key. Or hold a key down for push-to-talk.'],
      ['Firmware', 'Portable C++ on the nRF52840. It stores up to 32 profiles on the pedal and is built to sleep when idle.'],
      ['Configurator app', 'A Qt 6 / QML tray app that edits profiles over Bluetooth or USB. It is tested against the real firmware code.'],
      ['Printed holder', 'Parametric FreeCAD scripts generate a case that screws into the footswitch and keeps the antenna outside the metal.'],
    ],
    images: [
      { src: 'img/openpedal-configurator.jpg', alt: 'OpenPedal Configurator with a Teams calls profile: tap, long press and double press each send a keyboard shortcut' },
      { src: 'img/openpedal-holder.jpg', alt: 'Exploded 3D render of the OpenPedal holder: end cap, controller board on its battery, and the threaded round body' },
    ],
  }, {
    project: 'PLC diff',
    headline: 'See what changed in a PLC program, right in the pull request.',
    pitch:
      'PLC projects often live in shared folders with version numbers in the file name, and Git shows them as walls of XML. PLC diff reads the exported program and writes a short, readable list of what really changed, so a teammate can review it before it goes to a machine. The first working version reads PLCopen XML with Structured Text; Siemens TIA Portal and Rockwell exports come next.',
    points: [
      ['Readable changes', 'Names each changed block, network, variable and tag, with the old and new value side by side.'],
      ['Less noise', 'Compares the program, not the file, so reordering and timestamps don\'t show up as changes.'],
      ['In your Git host', 'Runs in GitHub Actions and keeps one comment on the pull request up to date. GitLab is planned.'],
      ['Read only', 'It works from exported files, never connects to a PLC, and your code stays in your own repo and CI.'],
    ],
    images: [
      { src: 'img/plc-diff-comment.jpg', alt: 'PLC diff output for a sample conveyor program: five changes, including a speed setting, a line of Structured Text and an input address' },
    ],
  }, {
    project: 'Rage Room',
    sourceLink: false,
    headline: 'Fill a padded white room with things, then smash them.',
    pitch:
      'A Windows game built in Godot. Furnish the room with up to six things, pick a bat, a sledgehammer or a crowbar, and break each one where you hit it, to your own music. Type "giant rusty fridge" and you get one. It is in development and being playtested, with a Steam release as the goal.',
    points: [
      ['Breaks where you hit', 'The game cuts every 3D model into pieces by itself, so a swing knocks loose the part it lands on.'],
      ['Type what you want', '192 objects made by the project\'s own scripts, in any size from tiny to colossal, 13 colors, and wood, metal, glass, gold or rust.'],
      ['Bring your own', 'Drop a GLB model on the window and it joins the list, ready to place and smash.'],
      ['Your room is kept', 'Points, layout and damage are saved, and one key puts everything back together.'],
    ],
    images: [
      { src: 'img/rage-room-before.jpg', alt: 'Rage Room: a padded white room with a television, rusty fridge, arcade machine, gold toilet, vase and red piano, seen by a player holding a bat' },
      { src: 'img/rage-room-after.jpg', alt: 'The same room after a few swings of a sledgehammer, with the television, toilet and vase in pieces on the floor' },
      { src: 'img/rage-room-build.jpg', alt: 'Rage Room build list, with a box for typing what you want and a list of objects' },
    ],
  }],
  // Each project's status comes live from its GitHub repo (see index.html).
  // `repo` is owner/name. Until that repo exists (or while it's private), the card
  // shows `status` instead. Create a public repo with that name and the card goes live.
  // `group` (optional) puts the tile under its own heading, below the other tiles.
  // `demo` (optional) is a link to try the project; the card shows a "try it" link.
  projects: [
    {
      name: 'Smart Home Planner', repo: 'JebadiahParillo/SmartHomePlanner', status: 'In development',
      demo: 'https://jebadiahparillo.github.io/SmartHomePlanner/',
      tags: ['TypeScript', 'React', 'Smart home'],
      blurb: 'Plan each room in a guided wizard, or start from a sample home, and get a shopping list of devices matched to your smart-home app, a floor plan and setup steps. It has a new look and works in your browser with example prices; checking the catalog and real prices is still in progress.',
    },
    {
      name: 'Personal website', repo: 'JebadiahParillo/JebadiahParillo.github.io', status: 'Live',
      tags: ['HTML', 'Tailwind', 'GitHub Pages'],
      blurb: 'This site. Plain HTML and vanilla JS, with project statuses pulled live from GitHub.',
    },
    {
      name: 'AI coding workflow', repo: 'JebadiahParillo/ai-workflow', status: 'Active',
      tags: ['Claude Code', 'Agent skills', 'Shape Up'],
      blurb: 'My evolving workflow for building software with Claude Code: reusable skills for planning, test-first builds and reviews, with work sized in scopes and planned by priority and usage. Version 5 runs a whole feature, bug fix or new project from one request, stopping only where a person needs to decide.',
    },
    {
      name: 'OpenPedal', repo: 'JebadiahParillo/OpenPedal', status: 'Released',
      tags: ['nRF52840', 'BLE HID', 'Qt 6 / QML'],
      blurb: 'DIY wireless foot pedal on a Nordic nRF board that pairs with Windows as a Bluetooth keyboard, with a Configurator app to set what each press does. Version 1.0.0 is out, with an installer, firmware, printable parts and build docs. Testing on battery power is next.',
    },
    {
      name: 'Encoder readout', repo: 'JebadiahParillo/EncoderReadout', status: 'In design',
      group: 'Work project ideas',
      tags: ['ESP32', 'Ethernet', 'Siemens S7'],
      blurb: 'A small ESP32 box that sits on a hoist PLC\'s network and shows the live encoder count and target on a 16x2 LCD, so the operator can see both at a glance. Spec and parts list are done; ordering parts for the first build is next.',
    },
    {
      name: 'Wedding planner', repo: 'JebadiahParillo/Wedding-planner', status: 'In development',
      demo: 'https://jebadiahparillo.github.io/Wedding-planner/',
      tags: ['Web app', 'Offline-first', 'Mobile'],
      blurb: 'A free seating and guest-list planner that runs on your phone with no account: paste your guests, add tables of any shape, drag to seat, and share the plan as a file or keep two phones in sync, encrypted end to end. The MVP and live sync are built; it\'s being tested on iPhone.',
    },
    {
      name: 'Multi-numpad mapper', repo: 'JebadiahParillo/multi-numpad-mapper', status: 'In development',
      tags: ['USB HID', 'Raw Input', 'Windows'],
      blurb: 'Turns several USB numpads into independent macro pads, each with its own key mappings. It will be set up from the same Windows app as OpenPedal, my foot pedal.',
    },
    {
      name: 'Targeting fixed speed induction motor starter', repo: 'JebadiahParillo/targeting-fixed-speed-induction-motor-starter', status: 'In design',
      group: 'Work project ideas',
      tags: ['STM32', 'Embedded', 'Hoist control'],
      blurb: 'A small controller for a hoist starter that lets an operator record a stop position by holding one button. In design; nothing built yet.',
    },
    {
      name: 'Wireless HTR foot pedal', repo: 'JebadiahParillo/wireless-htr-pedal', status: 'Idea',
      group: 'Work project ideas',
      tags: ['Functional safety', 'Wireless', 'Hold-to-run'],
      blurb: 'A safety-rated, wireless hold-to-run foot pedal for machine and stage motion control.',
    },
    {
      name: 'Hoist collision vision', repo: 'JebadiahParillo/hoist-collision-vision', status: 'Idea',
      group: 'Work project ideas',
      tags: ['OpenCV', 'Encoders', 'Stage automation'],
      blurb: 'Camera-based object detection for theatrical hoists. Combines vision with encoder data to send a stop signal before a load hits a set piece or a person.',
    },
    {
      name: 'OpenHMI', repo: 'JebadiahParillo/OpenHMI', status: 'Planned',
      tags: ['Qt 6 / QML', 'HMI', 'Modbus TCP'],
      blurb: 'An open-source (MIT) HMI designer that builds native operator apps for any OS and talks to any PLC, with no vendor-locked panel hardware. The plan for the first version, Modbus TCP first, and the architecture are done: a Windows designer and a Qt Quick runtime on a shared C++ core. Building it is next.',
    },
    {
      name: 'PLC diff', repo: 'JebadiahParillo/plc-diff', status: 'In development',
      tags: ['PLC', 'Git', 'Code review'],
      blurb: 'Readable diffs and pull-request review for PLC programs, in the Git host a team already uses. It came out of my research into what controls engineers keep asking for. The first version works end to end on PLCopen XML; Siemens and Rockwell exports are next, and recovering lost projects into Git comes later.',
    },
    {
      name: 'Rage Room', repo: 'JebadiahParillo/rage-room', status: 'In development',
      tags: ['Godot 4', 'GDScript', 'Windows game'],
      blurb: 'A Windows game where you fill a padded white room with things and smash them. Any 3D model breaks where you hit it, and you can type what you want to break. Building, three weapons, typing for objects, saving and smashing to your own music work; levels that unlock bigger rooms are being playtested.',
    },
    {
      name: 'Echo tunes', repo: 'JebadiahParillo/voice-assistant', status: 'Working',
      tags: ['Alexa skill', 'Docker', 'Self-hosted'],
      blurb: 'YouTube Music by voice on an Amazon Echo, which Alexa doesn\'t support by itself. It runs the open-source <a class="text-petrol hover:underline" href="https://github.com/denzilrdz/echo-tunes" target="_blank" rel="noopener">echo-tunes</a> skill privately on my home server. It is up and running, and playing from a phone is next. After that, a voice assistant that needs less of Amazon.',
    },
    {
      name: 'Wiring schematic CAD', repo: 'JebadiahParillo/wiring-schematic-cad', status: 'Idea',
      tags: ['CAD', 'Electrical design', 'UL 508A'],
      blurb: 'Software in the spirit of AutoCAD Electrical, designed from the ground up for wiring schematics.',
    },
    {
      name: 'CarPlay customizer', repo: 'JebadiahParillo/carplay-customizer', status: 'Idea',
      tags: ['iOS', 'Swift', 'CarPlay'],
      blurb: 'An iOS app for customizing your CarPlay setup.',
    },
    {
      name: 'Home server', repo: 'JebadiahParillo/home-server', status: 'Running',
      tags: ['Linux', 'Self-hosted', 'Home Assistant'],
      blurb: 'An old laptop turned into a self-hosted home server: private photo storage, a password manager, ad blocking and uptime alerts, reached remotely over a private VPN. Running day to day; a Home Assistant server on its own device is planned next.',
    },
    {
      name: 'Home Assistant server', repo: 'JebadiahParillo/ha-server', status: 'Planned',
      tags: ['Home Assistant', 'Docker', 'postmarketOS'],
      blurb: 'Turning an old OnePlus 6T phone into an always-on Home Assistant server, with Linux and Docker in place of Android. The plan is to run the house from it, with old tablets as control panels. The brief is written; setting up the phone is next.',
    },
    {
      name: 'PC power remote', repo: 'JebadiahParillo/PC-Remote', status: 'Working',
      tags: ['Mobile', 'Wake-on-LAN', 'Networking'],
      blurb: 'Wake, sleep, restart or shut down a home PC from a phone, and move files to it, through a small relay on a home server over a private VPN. Version 1 is installed and in daily use.',
    },
  ],
};
