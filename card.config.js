/*
  CARD SETTINGS — "The Regular", a Christmas card for Otsumami Japan.
  This file and game.js are the only two files you need to touch.
*/
window.CARD = {
  // This card has no charity: the thank-you screen's button invites people to the cafe's Instagram.
  charity: {
    name: "Otsumami Japan",
    url: "https://www.instagram.com/otsumamijapan/",
    why: "Japanese comfort food, made with care in Southwark.",
    button: "Like us on our Instagram",
    note: "Opens Otsumami Japan's Instagram."
  },

  // Used when the link doesn't say who the card is to / from.
  // (Make personalised links with make-link.html.)
  defaults: {
    to: "friend",
    from: "Otsumami Japan",
    message: "Merry Christmas! Something warm from Otsumami Japan.\nPlay it to the end — your regular is waiting."
  },


  // Colours of the card. Any CSS colour works.
  colours: {
    ground: "#1f3a6b",   // indigo table the envelope sits on
    envelope: "#faf6ee", // paper
    accent: "#c8281e",   // sun red: wax seal and buttons
    ink: "#1b1a1a"       // writing on paper
  },

  // Link to the template people can fork to make their own card. Leave "" to hide the link.
  templateUrl: "https://github.com/PlayableStories/PlayableWishes",

  // Small credit line on the last screen. Leave text "" to hide it.
  credit: { text: "Made with Into Storymode", url: "https://www.intostorymode.com" }
};
