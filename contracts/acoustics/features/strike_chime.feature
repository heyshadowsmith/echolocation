Feature: Strike a Resonance Chime

  Scenario Outline: A clap or a pebble makes a chime ring
    When I run "strike_chime" with:
      | verb   | locked |
      | <verb> | false  |
    Then the output is "resonance"

    Examples:
      | verb   |
      | clap   |
      | pebble |

  Scenario Outline: Another sound does not strike a chime
    When I run "strike_chime" with:
      | verb   | locked |
      | <verb> | false  |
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

  Scenario: A tap rings a bell of a chime lock
    When I run "strike_chime" with:
      | verb | locked |
      | tap  | true   |
    Then the output is "resonance"

  Scenario Outline: Only a tap rings a bell of a chime lock
    When I run "strike_chime" with:
      | verb   | locked |
      | <verb> | true   |
    Then the output is "no_resonance":
      | verb   |
      | <verb> |

    Examples:
      | verb    |
      | clap    |
      | pebble  |
      | landing |
      | chime   |

  Scenario: A resonance cannot last less than no time
    When I check a "resonance" with:
      | duration |
      | -1       |
    Then the value is rejected by "minimum" of "duration"

  Scenario Outline: A hunter heeds every sound, also the roll of an eye
    When I run "heed_sound" with:
      | verb   | listener |
      | <verb> | hunter   |
    Then the output is "heeds"

    Examples:
      | verb     |
      | roll     |
      | footstep |
      | clap     |

  Scenario Outline: Everything else heeds every sound but the roll of an eye
    When I run "heed_sound" with:
      | verb   | listener   |
      | <verb> | <listener> |
    Then the output is "<output>"

    Examples:
      | verb   | listener | output  |
      | roll   | spider   | ignores |
      | roll   | chime    | ignores |
      | roll   | wall     | ignores |
      | clap   | spider   | heeds   |
      | pebble | chime    | heeds   |

  Scenario: A listener must be a known thing
    When I run "heed_sound" with:
      | verb | listener |
      | clap | bat      |
    Then the input is rejected by "enum" of "listener"
