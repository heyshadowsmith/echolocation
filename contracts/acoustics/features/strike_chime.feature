Feature: Strike a Resonance Chime

  Scenario Outline: A yell or a pebble makes a chime ring
    When I run "strike_chime" with:
      | verb   |
      | <verb> |
    Then the output is "resonance"

    Examples:
      | verb   |
      | yell   |
      | pebble |

  Scenario Outline: Another sound does not strike a chime
    When I run "strike_chime" with:
      | verb   |
      | <verb> |
    Then the output is "no_resonance":
      | verb   |
      | <verb> |

    Examples:
      | verb     |
      | tap      |
      | footstep |
      | landing  |
      | chime    |
      | roll     |
      | flap     |
      | cry      |
      | crack    |

  Scenario: A resonance cannot last less than no time
    When I check a "resonance" with:
      | duration |
      | -1       |
    Then the value is rejected by "minimum" of "duration"

  Scenario Outline: A hunter heeds every sound, also the roll of an eye
    When I run "heed_sound" with:
      | verb   | listener | lesson |
      | <verb> | hunter   | false  |
    Then the output is "heeds"

    Examples:
      | verb     |
      | roll     |
      | footstep |
      | yell     |

  Scenario Outline: Everything else heeds every sound but the roll of an eye
    When I run "heed_sound" with:
      | verb   | listener   | lesson |
      | <verb> | <listener> | false  |
    Then the output is "<output>"

    Examples:
      | verb   | listener | output  |
      | roll   | spider   | ignores |
      | roll   | chime    | ignores |
      | roll   | wall     | ignores |
      | yell   | spider   | heeds   |
      | pebble | chime    | heeds   |

  Scenario Outline: In the tutorial, hunters and spiders ignore every sound
    When I run "heed_sound" with:
      | verb   | listener   | lesson |
      | <verb> | <listener> | true   |
    Then the output is "ignores"

    Examples:
      | verb     | listener |
      | yell     | hunter   |
      | footstep | hunter   |
      | roll     | hunter   |
      | pebble   | spider   |

  Scenario Outline: In the tutorial, chimes and walls still heed sounds
    When I run "heed_sound" with:
      | verb   | listener   | lesson |
      | <verb> | <listener> | true   |
    Then the output is "<output>"

    Examples:
      | verb   | listener | output  |
      | pebble | chime    | heeds   |
      | yell   | wall     | heeds   |
      | roll   | chime    | ignores |

  Scenario: A listener must be a known thing
    When I run "heed_sound" with:
      | verb | listener | lesson |
      | yell | bat      | false  |
    Then the input is rejected by "enum" of "listener"
