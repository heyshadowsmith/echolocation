Feature: Effects and echo stones in the view

  Scenario Outline: Each effect shows for a while
    When I run "time_effect" with:
      | effect   |
      | <effect> |
    Then the output is "effect_life"

    Examples:
      | effect  |
      | spark   |
      | arc     |
      | ring    |
      | stain   |
      | rubble  |
      | remains |
      | shards  |
      | crack   |
      | flash   |
      | landing |
      | flip    |
      | bolt    |
      | crackle |
      | grab    |
      | burst   |

  Scenario: An effect must be a known effect
    When I run "time_effect" with:
      | effect |
      | smoke  |
    Then the input is rejected by "enum" of "effect"

  Scenario Outline: A found stone does not show
    When I run "show_stone" with:
      | found | revealed   | status   |
      | true  | <revealed> | <status> |
    Then the output is "taken"

    Examples:
      | revealed | status  |
      | 1        | playing |
      | 0        | home    |

  Scenario Outline: At the threshold, the view marks each stone that the wanderer missed
    When I run "show_stone" with:
      | found | revealed | status   |
      | false | 0        | <status> |
    Then the output is "missed"

    Examples:
      | status  |
      | escaped |
      | home    |

  Scenario Outline: In play, a stone shows while a wave reveals it
    When I run "show_stone" with:
      | found | revealed   | status   |
      | false | <revealed> | <status> |
    Then the output is "<output>"

    Examples:
      | revealed | status  | output   |
      | 0.01     | playing | glimpsed |
      | 0.5      | dead    | glimpsed |
      | 0        | playing | unseen   |

  Scenario: A status must be a known status
    When I run "show_stone" with:
      | found | revealed | status |
      | false | 0        | lost   |
    Then the input is rejected by "enum" of "game_status"
