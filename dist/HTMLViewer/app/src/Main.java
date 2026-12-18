import javafx.application.Application;
import javafx.scene.Scene;
import javafx.scene.image.Image;
import javafx.scene.web.WebView;
import javafx.stage.Stage;
import javafx.concurrent.Worker;

import java.net.URL;
import java.nio.file.Path;
import java.nio.file.Paths;

public class Main extends Application {
    private final String[] data = {
        "texture/test.jpg",
        "マイゲーム画面"
    };

    public void start(Stage stage) throws Exception {
        WebView web = new WebView();

        URL location = Main.class
            .getProtectionDomain()
            .getCodeSource()
            .getLocation();

        Path jarPath = Paths.get(location.toURI());
        Path appDir = jarPath.getParent();

        Path baseDir = appDir.resolve("src");
        Path html = baseDir.resolve("index.html");
        Path iconPath = baseDir.resolve(data[0]);
        String windowTitle = data[1];

        System.out.println("HTML: " + html);
        System.out.println("Icon: " + iconPath);

        if (!html.toFile().exists()) {
            throw new RuntimeException(
                "index.html not found: " + html
            );
        }

        if (iconPath.toFile().exists()) {
            stage.getIcons().add(new Image(iconPath.toUri().toString()));
        } else {
            System.out.println("Icon not found: " + iconPath);
        }

        web.getEngine().getLoadWorker().stateProperty().addListener(
            (obs, oldState, newState) -> {
                System.out.println("HTML Load: " + newState);

                if (newState == Worker.State.FAILED) {
                    System.out.println(
                        web.getEngine()
                            .getLoadWorker()
                            .getException()
                    );
                }
            }
        );

        web.getEngine().setOnError(event -> {
            System.out.println("WebView Error: " + event.getMessage());
        });

        web.getEngine().load(html.toUri().toString());

        stage.setScene(new Scene(web));
        stage.setTitle(windowTitle);
        stage.setMaximized(true);
        stage.show();
    }

    public static void main(String[] args) {
        launch(args);
    }
}