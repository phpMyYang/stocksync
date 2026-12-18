<?php

use Illuminate\Support\Facades\Schedule;

Schedule::command('stocksync:purge-recycle-bin')->daily();
