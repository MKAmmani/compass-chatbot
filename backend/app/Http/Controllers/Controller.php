<?php

namespace App\Http\Controllers;

use App\Models\User;

abstract class Controller
{
    /**
     * The authenticated user making the request.
     */
    protected function currentUser(): User
    {
        return request()->user();
    }
}
