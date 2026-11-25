# EchoSense Windows Desktop Agent

The Windows Desktop Agent is a separate Python application responsible for:

1. **Continuous Local Audio Monitoring**: Captures microphone audio locally without uploading raw audio streams to the cloud.
2. **ML Inference**: Runs the pretrained feature extractor (YAMNet / PANNs / BEATs) and user-isolated personalized classifiers.
3. **System Volume & Audio Control**: Executes configured actions (reducing Windows master volume, ducking/pausing media, showing desktop notifications).
4. **Backend Synchronization**:
   - `POST /api/devices/register`
   - `POST /api/devices/heartbeat`
   - `GET /api/sounds`
   - `GET /api/actions`
   - `GET /api/detections`

