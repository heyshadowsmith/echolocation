Feature: Hollow walls in a snapshot from the host

  Scenario: The guest shows the hit on a wall that the host struck
    When I run "take_wall" with:
      | was   | now    |
      | whole | struck |
    Then the output is "struck_at_host":
      | struck | shattered | wipes_ink |
      | true   | false     | false     |

  Scenario Outline: The guest shows the shatter of a wall that opened at the host, and wipes its ink
    When I run "take_wall" with:
      | was   | now  |
      | <was> | open |
    Then the output is "opened_at_host":
      | struck | shattered | wipes_ink |
      | false  | true      | true      |

    Examples:
      | was    |
      | whole  |
      | struck |

  Scenario Outline: The guest shows nothing for a wall that did not change
    When I run "take_wall" with:
      | was   | now   |
      | <was> | <now> |
    Then the output is "unchanged":
      | struck | shattered | wipes_ink |
      | false  | false     | false     |

    Examples:
      | was    | now    |
      | whole  | whole  |
      | struck | struck |
      | open   | open   |

  Scenario: A wall state must be a known state
    When I run "take_wall" with:
      | was   | now    |
      | whole | molten |
    Then the input is rejected by "enum" of "wall_state"
