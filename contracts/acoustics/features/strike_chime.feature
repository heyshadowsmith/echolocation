Feature: Strike a Resonance Chime

  Scenario Outline: A clap or a pebble makes a chime ring for 8 seconds
    When I run "strike_chime" with:
      | verb   |
      | <verb> |
    Then the output is "resonance":
      | duration |
      | 8        |

    Examples:
      | verb   |
      | clap   |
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
