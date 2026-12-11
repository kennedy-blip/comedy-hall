package com.laughloom.app

import android.os.Bundle
import com.getcapacitor.BridgeActivity
import com.laughloom.app.plugins.LaughAlarmPlugin
import com.laughloom.app.plugins.LaughTimerPlugin

class MainActivity : BridgeActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        registerPlugin(LaughAlarmPlugin::class.java)
        registerPlugin(LaughTimerPlugin::class.java)
        super.onCreate(savedInstanceState)
    }
}
