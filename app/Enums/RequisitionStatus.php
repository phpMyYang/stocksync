<?php

namespace App\Enums;

enum RequisitionStatus: string
{
    case PENDING = 'pending';
    case APPROVED = 'approved';
    case PARTIALLY_APPROVED = 'partially_approved';
    case READY_FOR_PICKUP = 'ready_for_pickup';
    case RELEASED = 'released';
    case REJECTED = 'rejected';
}
