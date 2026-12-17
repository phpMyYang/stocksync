<?php

namespace App\Enums;

enum AdjustmentType: string
{
    case DAMAGED = 'damaged';
    case EXPIRED = 'expired';
    case MISSING = 'missing';
    case AUDIT_VARIANCE = 'audit_variance';
}
