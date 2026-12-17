<?php

namespace App\Enums;

enum StockMovementType: string
{
    case STOCK_IN = 'stock_in';
    case POS_SALE = 'pos_sale';
    case POS_VOID_RETURN = 'pos_void_return';
    case DEPARTMENT_RELEASE = 'department_release';
    case FREE_STUDENT_CLAIM = 'free_student_claim';
    case ADJUSTMENT_IN = 'adjustment_in';
    case ADJUSTMENT_OUT = 'adjustment_out';
}
