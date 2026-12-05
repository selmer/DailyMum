# v1 Wire Baseline

Compared the original producer and `firmware/libraries/DailyMumBundle/src/DailyMumBundle.h`. Both use 288,256 bytes, two MSB-first ink planes per frame, three SHA-256 frame digests, and programme validity bounded by the local day and two-hour source limit. The producer's synthetic bundle tests passed against these literals. The ESP32 ran the same header and plane checks in temporary firmware and accepted all three frame digests. The evidence covers the shared decoder. Network staging and activated storage were outside this test. See [panel evidence](panel-photo.md).
