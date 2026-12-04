import math
from typing import Tuple


Point = Tuple[float, float]


def calculate_angle(
    point_a: Point,
    point_b: Point,
    point_c: Point,
) -> float:
    """
    Calculate the angle ABC in degrees.

    point_b is the joint whose angle is being measured.
    """

    angle = math.degrees(
        math.atan2(
            point_c[1] - point_b[1],
            point_c[0] - point_b[0],
        )
        - math.atan2(
            point_a[1] - point_b[1],
            point_a[0] - point_b[0],
        )
    )

    angle = abs(angle)

    if angle > 180:
        angle = 360 - angle

    return round(angle, 2)