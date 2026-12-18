import factory

from apps.users.models import User


class UserFactory(factory.django.DjangoModelFactory):
    class Meta:
        model = User

    username = factory.Sequence(lambda n: f"user{n}")
    email = factory.LazyAttribute(lambda o: f"{o.username}@example.com")
    # Password() hashes the value before saving (a post-generation set_password()
    # would leave the hash unsaved).
    password = factory.django.Password("pass12345")
