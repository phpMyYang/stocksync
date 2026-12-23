<?php

use Illuminate\Support\Facades\Schedule;

Schedule::command('stocksync:purge-recycle-bin')->daily();
Schedule::command('stocksync:auto-backup --keep=7')->dailyAt('02:00');
