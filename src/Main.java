import javafx.application.Application;
import javafx.scene.Scene;
import javafx.scene.image.Image;
import javafx.scene.web.WebView;
import javafx.stage.Stage;
import java.io.File;

public class Main extends Application {
    private final String[] appConfig = {"タイトル", "test.jpg"};

    @Override
    public void start(Stage stage) {
        String title = appConfig[0];
        String iconFileName = appConfig[1];

        WebView web = new WebView();

        File iconFile = new File("src/texture", iconFileName);
        if (iconFile.exists()) {
            stage.getIcons().add(new Image(iconFile.toURI().toString()));
        }

        File html = new File("src/index.html");
        web.getEngine().load(html.toURI().toString());

        stage.setScene(new Scene(web));
        stage.setTitle(title);
        stage.setMaximized(true);
        stage.show();
    }

    public static void main(String[] args) {
        launch(args);
    }
}