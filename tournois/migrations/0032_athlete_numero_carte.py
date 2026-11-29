from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('tournois', '0031_athlete_postes'),
    ]

    operations = [
        migrations.AddField(
            model_name='athlete',
            name='numero_carte',
            field=models.PositiveSmallIntegerField(blank=True, null=True),
        ),
    ]
