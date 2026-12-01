Feature: Emit a sound

  Scenario Outline: An action makes a ripple with the radius of its verb
    When I run "emit_sound" with:
      | verb   | surface   | intensity   |
      | <verb> | <surface> | <intensity> |
    Then the output is "ripple":
      | radius   |
      | <radius> |

    Examples:
      | verb     | surface | intensity | radius |
      | footstep | stone   | 0         | 110    |
      | landing  | stone   | 0         | 140    |
      | landing  | stone   | 1         | 330    |
      | tap      | air     | 0         | 210    |
      | tap      | moss    | 0         | 210    |
      | clap     | air     | 0         | 210    |
      | clap     | stone   | 0.5       | 430    |
      | clap     | moss    | 1         | 650    |
      | pebble   | stone   | 0         | 90     |
      | pebble   | stone   | 1         | 330    |
      | chime    | air     | 0         | 360    |
      | roll     | stone   | 0         | 150    |
      | flap     | air     | 0         | 180    |
      | cry      | moss    | 1         | 480    |
      | crack    | stone   | 0         | 160    |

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
      | rule    | definition    | verb  | surface | intensity |
      | enum    | verb          | shout | stone   | 0         |
      | enum    | surface       | tap   | water   | 0         |
      | minimum | intensity     | clap  | air     | -0.1      |
      | maximum | intensity     | clap  | air     | 1.5       |
      | required | sound_request | tap  | air     |           |

  Scenario Outline: A ripple needs a radius in range
    When I check a "ripple" with:
      | radius   |
      | <radius> |
    Then the value is rejected by "<rule>" of "<definition>"

    Examples:
      | rule             | definition | radius |
      | exclusiveMinimum | radius     | 0      |
      | maximum          | radius     | 651    |
      | required         | ripple     |        |

  Scenario: A silence names its surface
    When I check a "silence" with:
      | surface |
      |         |
    Then the value is rejected by "required" of "silence"
