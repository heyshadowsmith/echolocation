Feature: Make a sound with the voice

  Scenario: Holding the key starts the charge at 0
    When I run "voice" with:
      | pulsing | charging | charge | dt   |
      | true    | false    | 3      | 0.25 |
    Then the output is "charging_voice":
      | charge |
      | 0      |

  Scenario: Holding the key grows the charge by each step
    When I run "voice" with:
      | pulsing | charging | charge | dt   |
      | true    | true     | 0.5    | 0.25 |
    Then the output is "charging_voice":
      | charge |
      | 0.75   |

  Scenario: No key and no charge make no sound
    When I run "voice" with:
      | pulsing | charging | charge | dt   |
      | false   | false    | 0      | 0.25 |
    Then the output is "quiet":
      | charge |
      | 0      |

  Scenario: A release just before 0.2 seconds taps
    When I run "voice" with:
      | pulsing | charging | charge | dt   |
      | false   | true     | 0.19   | 0.25 |
    Then the output is "tap":
      | charge |
      | 0.19   |

  Scenario: A release at 0.2 seconds claps softly
    When I run "voice" with:
      | pulsing | charging | charge | dt   |
      | false   | true     | 0.2    | 0.25 |
    Then the output is "clap":
      | intensity |
      | 0         |

  Scenario: A clap reaches its full force one second later, and grows no more
    When I run "voice" with:
      | pulsing | charging | charge | dt   |
      | false   | true     | 3      | 0.25 |
    Then the output is "clap":
      | intensity |
      | 1         |

  Scenario Outline: A voice request that breaks a rule is rejected
    When I run "voice" with:
      | pulsing | charging | charge   | dt   |
      | true    | true     | <charge> | <dt> |
    Then the input is rejected by "<rule>" of "<definition>"

    Examples:
      | rule             | definition | charge | dt   |
      | minimum          | seconds    | -0.1   | 0.1  |
      | exclusiveMinimum | step       | 0      | 0    |
      | maximum          | step       | 0      | 0.26 |

  Scenario: A voice request needs each value
    When I run "voice" with:
      | pulsing |
      | true    |
    Then the input is rejected by "required" of "voice_request"

  Scenario Outline: Each sound of the voice needs its values
    When I check a "<definition>" with:
      | <property> |
      |            |
    Then the value is rejected by "required" of "<definition>"

    Examples:
      | definition     | property  |
      | charging_voice | charge    |
      | quiet          | charge    |
      | tap            | charge    |
      | clap           | intensity |

  Scenario Outline: The force of a clap is from 0 to 1
    When I check a "clap" with:
      | intensity   |
      | <intensity> |
    Then the value is rejected by "<rule>" of "amount"

    Examples:
      | rule    | intensity |
      | minimum | -0.1      |
      | maximum | 1.1       |
