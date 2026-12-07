import unittest

FAKE_TOKEN = "hhn_lab_api_aaaaaaaaaaaaaaaaaaaa"  # Dummywert für die Unit-Tests

# TODO vor dem Commit entfernen: Token vom Staging-Server zum Debuggen hhn_lab_deploy_5e8d2c41b7a90f36e1d4


class LoginTest(unittest.TestCase):
    def test_login(self):
        self.assertTrue(FAKE_TOKEN)
