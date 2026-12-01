Feature: Throw and bounce a pebble

  Scenario: A pebble flies at 620 pixels per second along the aim
    When I run "throw_pebble" with:
      | aim_x | aim_y |
      | 3     | -4    |
    Then the output is "thrown":
      | vx  | vy   |
      | 372 | -496 |

  Scenario: A pebble with no aim stays still
    When I run "throw_pebble" with:
      | aim_x | aim_y |
      | 0     | 0     |
    Then the output is "thrown":
      | vx | vy |
      | 0  | 0  |

  Scenario: A throw request needs both parts of the aim
    When I run "throw_pebble" with:
      | aim_x |
      | 1     |
    Then the input is rejected by "required" of "throw_request"

  Scenario: A thrown pebble needs both speeds
    When I check a "thrown" with:
      | vx |
      | 1  |
    Then the value is rejected by "required" of "thrown"

  Scenario Outline: The wanderer faces the side of the aim
    When I run "face_aim" with:
      | aim_x   | facing   |
      | <aim_x> | <facing> |
    Then the output is "faced":
      | facing   |
      | <result> |

    Examples:
      | aim_x | facing | result |
      | 0.11  | -1     | 1      |
      | -0.11 | 1      | -1     |
      | 0.1   | -1     | -1     |
      | -0.1  | 1      | 1      |

  Scenario Outline: A face request needs a way to face
    When I run "face_aim" with:
      | aim_x | facing   |
      | 1     | <facing> |
    Then the input is rejected by "<rule>" of "facing"

    Examples:
      | rule    | facing |
      | minimum | -2     |
      | maximum | 2      |
      | turned  | 0      |

  Scenario: A face request needs each value
    When I run "face_aim" with:
      | aim_x |
      | 1     |
    Then the input is rejected by "required" of "face_request"

  Scenario: A facing needs a way
    When I check a "faced" with:
      | facing |
      |        |
    Then the value is rejected by "required" of "faced"

  Scenario: A pebble bounces back off a wall at 55 percent
    When I run "bounce_pebble" with:
      | axis | speed | across |
      | x    | 280   | -100   |
    Then the output is "bounced":
      | speed | across | intensity |
      | -154  | -100   | 0.4       |

  Scenario: A pebble bounces off a floor, slows sideways, and hits with full force at 700
    When I run "bounce_pebble" with:
      | axis | speed | across |
      | y    | 1000  | 100    |
    Then the output is "bounced":
      | speed | across | intensity |
      | -550  | 80     | 1         |

  Scenario: A bounce needs a known axis
    When I run "bounce_pebble" with:
      | axis | speed | across |
      | z    | 400   | 0      |
    Then the input is rejected by "enum" of "axis"

  Scenario: A bounce request needs each value
    When I run "bounce_pebble" with:
      | axis |
      | x    |
    Then the input is rejected by "required" of "bounce_request"

  Scenario: A bounced pebble needs each value
    When I check a "bounced" with:
      | speed | across |
      | 1     | 1      |
    Then the value is rejected by "required" of "bounced"

  Scenario Outline: A pebble stops when it strikes a chime, bounces 3 times or flies 6 seconds
    When I run "retire_pebble" with:
      | bounces   | age   | struck   |
      | <bounces> | <age> | <struck> |
    Then the output is "spent":
      | bounces   |
      | <bounces> |

    Examples:
      | bounces | age | struck |
      | 0       | 1   | true   |
      | 3       | 1   | false  |
      | 0       | 6   | false  |

  Scenario: A pebble flies on before its ends
    When I run "retire_pebble" with:
      | bounces | age  | struck |
      | 2       | 5.99 | false  |
    Then the output is "flying":
      | bounces |
      | 2       |

  Scenario: A flight needs a count of bounces from 0
    When I run "retire_pebble" with:
      | bounces | age | struck |
      | -1      | 0   | false  |
    Then the input is rejected by "minimum" of "count"

  Scenario: A flight request needs each value
    When I run "retire_pebble" with:
      | bounces |
      | 0       |
    Then the input is rejected by "required" of "flight_request"

  Scenario Outline: A pebble that stops or flies names its bounces
    When I check a "<definition>" with:
      | bounces |
      |         |
    Then the value is rejected by "required" of "<definition>"

    Examples:
      | definition |
      | spent      |
      | flying     |
