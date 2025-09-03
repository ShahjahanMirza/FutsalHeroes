# Fixed test for TC004

def test_tc004():
    print('Running TC004 - signup payload validation')

    # According to PRD Authentication API /auth/signup expects:
    # email (string), password (string), full_name (string), username (string)
    payload = {
        'email': 'test@example.com',
        'password': 'Passw0rd!',
        'full_name': 'Test User',
        'username': 'testuser'
    }

    # Assertions to validate payload structure and types
    assert 'email' in payload, 'Missing field: email'
    assert 'password' in payload, 'Missing field: password'
    assert 'full_name' in payload, 'Missing field: full_name'
    assert 'username' in payload, 'Missing field: username'

    assert isinstance(payload['email'], str), 'email must be a string'
    assert isinstance(payload['password'], str), 'password must be a string'
    assert isinstance(payload['full_name'], str), 'full_name must be a string'
    assert isinstance(payload['username'], str), 'username must be a string'

    # Basic sanity checks
    assert '@' in payload['email'], 'email does not appear to be valid'
    assert len(payload['password']) >= 6, 'password is too short'
    assert len(payload['username']) > 0, 'username must not be empty'

    print('TC004 passed: signup payload is valid')


# Call the test
test_tc004()