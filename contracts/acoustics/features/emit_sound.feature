Feature: Emit a sound

  Scenario Outline: A sound that moss does not absorb makes a ripple
    When I run "emit_sound" with:
      | verb   | surface   | intensity   |
      | <verb> | <surface> | <intensity> |
    Then the output is "ripple"

    Examples:
      | verb     | surface | intensity |
      | footstep | stone   | 0         |
      | landing  | stone   | 0         |
      | landing  | stone   | 1         |
      | tap      | air     | 0         |
      | tap      | moss    | 0         |
      | yell     | air     | 0         |
      | yell     | stone   | 0.5       |
      | yell     | moss    | 1         |
      | pebble   | stone   | 0         |
      | pebble   | stone   | 1         |
      | chime    | air     | 0         |
      | roll     | stone   | 0         |
      | flap     | air     | 0         |
      | cry      | moss    | 1         |
      | crack    | stone   | 0         |

  Scenario Outline: Velvet Moss absorbs a footstep, a landing and a pebble
    When I run "emit_sound" with:
      | verb   | surface | intensity |
      | <verb> | moss    | 1         |
    Then the output is "silence":
      | surface |
      | moss    |

    Examples:
      | verb     |
      | footstep |
      | landing  |
      | pebble   |
      | roll     |

  Scenario Outline: A sound request that breaks a rule is rejected
    When I run "emit_sound" with:
      | verb   | surface   | intensity   |
      | <verb> | <surface> | <intensity> |
    Then the input is rejected by "<rule>" of "<definition>"

    Examples:
      | rule    | definition | verb  | surface | intensity |
      | enum    | verb       | shout | stone   | 0         |
      | enum    | surface    | tap   | water   | 0         |
      | minimum | intensity  | yell  | air     | -0.1      |
      | maximum | intensity  | yell  | air     | 1.5       |

  Scenario Outline: A ripple needs a radius in range
    When I check a "ripple" with:
      | radius   |
      | <radius> |
    Then the value is rejected by "<rule>" of "<definition>"

    Examples:
      | rule             | definition | radius |
      | exclusiveMinimum | radius     | 0      |
      | maximum          | radius     | 651    |
